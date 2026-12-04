const { Client } = require('ldapts');
const fs = require('fs');
const path = require('path');

/**
 * Helper to parse group names from distinguished names
 * @param {string[]|string} memberOf 
 * @returns {string[]}
 */
const parseADGroups = (memberOf) => {
  if (!memberOf) return [];
  const groups = Array.isArray(memberOf) ? memberOf : [memberOf];
  return groups.map((groupDn) => {
    const val = String(groupDn);
    const match = val.match(/^CN=([^,]+)/i);
    return match ? match[1] : val;
  });
};

/**
 * Safely extracts a single string value from an LDAP attribute.
 */
const getSingleString = (val, fallback = '') => {
  if (val === undefined || val === null) return fallback;
  if (Array.isArray(val)) {
    return val.length > 0 ? String(val[0]) : fallback;
  }
  return String(val);
};

/**
 * Authenticate user via LDAPS or mock fallback.
 * @param {string} username - User account name (e.g. np1377 or np1377@vidyagyan.in)
 * @param {string} password - Password
 * @returns {Promise<{username: string, fullName: string, role: 'teacher' | 'admin'}>}
 */
const authenticate = async (username, password) => {
  // Extract clean username for mock checking and general reference
  const cleanUsername = username.split('@')[0].toLowerCase();

  // Mock Authentication for development / testing
  if (process.env.MOCK_LDAP === 'true') {
    console.log(`[LDAP Mock] Authenticating: ${cleanUsername}`);
    
    // Mock admin credentials
    if (cleanUsername === 'admin') {
      if (password === 'admin' || password === 'admin123') {
        return {
          username: 'admin',
          fullName: 'System Administrator',
          role: 'admin'
        };
      }
      throw new Error('Invalid Admin password');
    }

    // Mock teacher lookup from CSV
    const csvPath = path.join(__dirname, '../data/teachers.csv');
    if (fs.existsSync(csvPath)) {
      const content = fs.readFileSync(csvPath, 'utf8');
      const lines = content.split('\n').slice(1); // skip header
      for (const line of lines) {
        if (!line.trim()) continue;
        const [email, fullName] = line.split(',');
        const tUsername = email.split('@')[0].toLowerCase();
        
        if (cleanUsername === tUsername) {
          return {
            username: tUsername,
            fullName: fullName.trim(),
            role: 'teacher'
          };
        }
      }
    }

    // Generic teacher test bypass
    if (cleanUsername.startsWith('teacher')) {
      return {
        username: cleanUsername,
        fullName: cleanUsername.charAt(0).toUpperCase() + cleanUsername.slice(1),
        role: 'teacher'
      };
    }
    
    throw new Error('User not found in mock directory or invalid credentials');
  }

  // Real LDAP / Active Directory Authentication using ldapts
  const sAMAccountName = username.split('@')[0];
  const bindUser = process.env.LDAP_BIND_DN_TEMPLATE.replace('{{username}}', sAMAccountName);
  console.log(`🔌 [LDAP] Connecting to LDAP URL: ${process.env.LDAP_URL} and attempting bind for UPN: ${bindUser}`);

  const client = new Client({
    url: process.env.LDAP_URL,
    timeout: 10000,
    connectTimeout: 10000,
    tlsOptions: {
      rejectUnauthorized: process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0'
    }
  });

  try {
    // 1. Attempt Bind (authentication)
    await client.bind(bindUser, password);
    console.log(`✅ [LDAP] Bind successful for: ${bindUser}`);

    // 2. Fetch user profile from Active Directory
    const searchOptions = {
      filter: `(|(sAMAccountName=${sAMAccountName})(userPrincipalName=${bindUser}))`,
      scope: 'sub',
      attributes: ['sAMAccountName', 'displayName', 'mail', 'memberOf', 'distinguishedName', 'cn']
    };

    const { searchEntries } = await client.search(process.env.LDAP_BASE_DN, searchOptions);

    if (!searchEntries || searchEntries.length === 0) {
      throw new Error(`User account attributes not found in Active Directory for sAMAccountName: ${sAMAccountName}`);
    }

    const userEntry = searchEntries[0];
    const displayName = getSingleString(userEntry.displayName || userEntry.cn || sAMAccountName);
    const adGroups = parseADGroups(userEntry.memberOf);

    // 3. Verify group membership and role assignment
    const adminGroupName = process.env.ADMIN_LDAP_GROUPS || '';
    const teacherGroupName = process.env.TEACHER_LDAP_GROUPS || '';

    if (!adminGroupName || !teacherGroupName) {
      throw new Error('LDAP Group configuration is missing in server environment .env variables');
    }

    const isAdmin = adGroups.some(
      (group) => group.toLowerCase() === adminGroupName.toLowerCase()
    ) || (userEntry.memberOf && Array.isArray(userEntry.memberOf) && userEntry.memberOf.some(
      (groupDn) => String(groupDn).toLowerCase().includes(`cn=${adminGroupName.toLowerCase()}`)
    ));

    const isTeacher = adGroups.some(
      (group) => group.toLowerCase() === teacherGroupName.toLowerCase()
    ) || (userEntry.memberOf && Array.isArray(userEntry.memberOf) && userEntry.memberOf.some(
      (groupDn) => String(groupDn).toLowerCase().includes(`cn=${teacherGroupName.toLowerCase()}`)
    ));

    let role = null;
    if (isAdmin) role = 'admin';
    else if (isTeacher) role = 'teacher';

    if (!role) {
      throw new Error('Access Denied: User is not in an authorized LDAP group');
    }

    return {
      username: sAMAccountName.toLowerCase(),
      fullName: displayName,
      role
    };
  } catch (error) {
    console.error(`❌ [LDAP] Authentication/Search failed: ${error.message}`);
    throw new Error(error.message || 'Authentication failed');
  } finally {
    try {
      await client.unbind();
    } catch (unbindErr) {
      // Ignore unbind issues
    }
  }
};

module.exports = {
  authenticate
};
