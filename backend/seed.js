const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const Report = require('./models/Report');

const activitiesList = [
  {
    name: "Inter-House Cricket Tournament",
    content: "<p>The annual Inter-House Cricket Tournament was held over five days at the main sports oval. Teams from all four houses (Red, Blue, Green, Yellow) participated in a knock-out format. The final match was played between Red House and Blue House, with Red House winning by 12 runs. Outstanding performance by the captain of Red House who scored a half-century.</p><p>Key achievements:</p><ul><li>Increased student participation in outdoor sports.</li><li>Excellent team coordination and sportsmanship displayed by all houses.</li><li>Selected 15 potential players for the school varsity team.</li></ul>",
  },
  {
    name: "VGD Robo Expo & Cyber Fair",
    content: "<p>Students from classes 9 to 12 organized the VGD Robo Expo showing off custom-built robots and automated systems built using Arduino and Raspberry Pi microcontrollers. Exhibits included line-following robots, obstacle avoidance bots, smart garbage monitoring bins, and remote-controlled robotic arms. The event was inaugurated by the Director and visited by 300+ students and parents.</p>",
  },
  {
    name: "Annual English Debate Championship",
    content: "<p>The Literary Society organized the Annual English Debate Championship. The topic for the debate was <strong>'Generative AI: A threat to human creativity or an enhancer of cognitive capabilities?'</strong>. Over 24 participants competed. The debate was evaluated by a guest panel of professors from regional colleges. Speakers showcased critical analytical skills and persuasive arguments.</p>",
  },
  {
    name: "Inter-School Mathematics Olympiad",
    content: "<p>Our campus proudly hosted the Inter-School Mathematics Olympiad, bringing together teams from 15 schools across the district. The competition consisted of three rigorous rounds: individual test, team puzzle-solving, and a final rapid-fire quiz. Our senior team secured the overall second runner-up position, showcasing advanced problem-solving logic.</p>",
  },
  {
    name: "Drama & Cultural Night Celebration",
    content: "<p>A grand Cultural Night and Drama Fest was organized in the auditorium. The highlight of the evening was a 45-minute theatrical production of Shakespeare's <em>Macbeth</em> adapted for school students, followed by classical fusion dance performances. The student directors managed light, sound, and stage setups with professional excellence.</p>",
  },
  {
    name: "Eco Club Tree Plantation Drive",
    content: "<p>To mark World Environment Day, the Eco Club organized a community tree-planting drive around the school's green belt. Students, along with local environment activists, planted over 150 saplings of native species such as Neem, Peepal, and Gulmohar. The club has assigned teams of students to nurture these saplings over the coming academic session.</p>",
  },
  {
    name: "Yoga & Wellness Weekend Camp",
    content: "<p>A three-day residential Yoga and Wellness camp was conducted to promote physical fitness and mental well-being among high school students. Guided by certified instructors, students practiced pranayama, surya namaskars, and meditation sessions. Seminars on balanced nutrition and screen-time management were also held.</p>",
  },
  {
    name: "Inter-House Football League",
    content: "<p>The Inter-House Football League concluded with intense final rounds. Green House faced Yellow House in the finals, securing a 2-1 victory in a penalty shootout. The matches drew large student crowds and fostered a strong spirit of inter-house camaraderie and healthy competition.</p>",
  },
  {
    name: "Poetry Slam and Creative Writing Fest",
    content: "<p>The Department of English hosted a Poetry Slam and Creative Writing competition. Students wrote and presented original poems and short stories centered on the theme of 'Resilience and Hope'. Winners were selected based on structural delivery, vocabulary, and creative expression.</p>",
  },
  {
    name: "VGD Hackathon: Solutions for Local Problems",
    content: "<p>A 24-hour coding hackathon was hosted for computer science students. Participating teams developed functional prototypes addressing real-world problems. The winning project was an offline-first mobile app helping local farmers track daily market crop prices and weather advisories.</p>",
  },
  {
    name: "Fine Arts & Photography Exhibition",
    content: "<p>The Creative Arts Department organized an exhibition displaying student artwork, charcoal sketches, pottery, and digital photographs. The gallery showcased the diverse creative capabilities of our students. Parents and visitors appreciated the creative depth and technical skill of the exhibits.</p>",
  },
  {
    name: "Invitational Volleyball Gold Cup",
    content: "<p>Six regional schools participated in the Invitational Volleyball Gold Cup. The tournament featured league matches followed by semi-finals. Our school volleyball team demonstrated excellent spikes and blocks, winning the championship trophy after a thrilling final match.</p>",
  },
  {
    name: "Social Science History Exhibit",
    content: "<p>The History Club put together a museum-style exhibit depicting ancient civilizations (Indus Valley, Mesopotamian, and Egyptian). Students created detailed clay models of ancient architecture, drainage networks, and tools. Interactive presentations helped visitors understand historical developments.</p>",
  },
  {
    name: "National Youth Parliament Simulation",
    content: "<p>A simulated session of the Indian Parliament was conducted by political science students. Highlighting democratic values, students assumed roles of Cabinet Ministers, Opposition Leaders, and the Speaker. The session debated key mock bills regarding public education reforms and digital safety.</p>",
  },
  {
    name: "Cyber Security & Digital Safety Workshop",
    content: "<p>A cyber-safety expert conducted interactive sessions for middle and high school students. The workshop detailed guidelines on securing online profiles, recognizing phishing attempts, identifying cyberbullying, and understanding responsible digital footprint creation.</p>",
  },
  {
    name: "Inter-House Chess Championship",
    content: "<p>The chess championship featured rapid and blitz matches across all houses. Junior and senior players competed on separate tables. The event highlighted logical reasoning and tactical planning skills. Yellow House secured the highest overall points to win the championship banner.</p>",
  },
  {
    name: "Astronomy Club Night Sky Gazing",
    content: "<p>The Astronomy Club organized a night-sky viewing camp on the hostel terrace. Utilizing high-resolution reflector telescopes, students observed lunar craters, Saturn's ring system, and Jupiter's four Galilean moons. The physics department gave short lectures on stellar lifecycles.</p>",
  },
  {
    name: "Independence Day Parade and Choir",
    content: "<p>The campus celebrated Independence Day with traditional enthusiasm. The event began with the hoisting of the national flag, followed by a march past by the student council. The school choir performed a medley of patriotic songs, followed by speeches celebrating freedom and service.</p>",
  },
  {
    name: "Annual 5K Cross-Country Marathon",
    content: "<p>The physical education department organized the Annual Cross-Country Run along the perimeter path of the campus. Over 150 boys and girls completed the 5-kilometer marathon. Medals and certificates were awarded to the top ten finishers in both categories, promoting daily running and cardio fitness.</p>",
  },
  {
    name: "Commerce Guild Business Pitch Competition",
    content: "<p>Young entrepreneurs presented innovative business ideas to a mock panel of venture capital judges during the Business Pitch Competition. The teams prepared detailed pitch decks covering market analysis, operations, and financial projections. Ideas ranged from sustainable packaging to student tutoring services.</p>",
  }
];

const seedReports = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/activity_reports';
    console.log(`Connecting to MongoDB at: ${mongoUri}...`);
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB successfully.');

    // Clear existing reports
    console.log('Clearing old reports...');
    await Report.deleteMany({});
    console.log('Database cleared.');

    // Load teachers
    const teachers = [];
    const teachersPath = path.join(__dirname, 'data/teachers.csv');
    if (!fs.existsSync(teachersPath)) {
      throw new Error(`teachers.csv not found at ${teachersPath}`);
    }
    const teachersContent = fs.readFileSync(teachersPath, 'utf8');
    const teacherLines = teachersContent.split('\n').slice(1);
    for (const line of teacherLines) {
      if (!line.trim()) continue;
      const [email, fullName] = line.split(',');
      if (email && fullName) {
        teachers.push({
          id: email.trim(),
          name: fullName.trim(),
          username: email.split('@')[0].trim().toLowerCase()
        });
      }
    }

    // Load students
    const students = [];
    const studentsPath = path.join(__dirname, 'data/students.csv');
    if (!fs.existsSync(studentsPath)) {
      throw new Error(`students.csv not found at ${studentsPath}`);
    }
    const studentsContent = fs.readFileSync(studentsPath, 'utf8');
    const studentLines = studentsContent.split('\n').slice(1);
    for (const line of studentLines) {
      if (!line.trim()) continue;
      const [email, fullName] = line.split(',');
      if (email && fullName) {
        students.push({
          id: email.trim(),
          name: fullName.trim()
        });
      }
    }

    if (teachers.length === 0 || students.length === 0) {
      throw new Error('Teachers or students CSV data is empty. Please verify CSV files.');
    }

    console.log(`Loaded ${teachers.length} teachers and ${students.length} students from CSV.`);

    const getRand = (arr, count) => {
      const shuffled = [...arr].sort(() => 0.5 - Math.random());
      return shuffled.slice(0, count);
    };

    const statusOptions = ['draft', 'submitted', 'published'];

    const newReports = [];

    for (let i = 0; i < 20; i++) {
      const activity = activitiesList[i];
      
      // Select 1 to 3 random teachers incharge
      const selectedTeachers = getRand(teachers, Math.floor(Math.random() * 3) + 1).map(t => ({
        id: t.id,
        name: t.name
      }));

      // Select 5 to 15 random students
      const studentCount = Math.floor(Math.random() * 11) + 5;
      const selectedStudents = getRand(students, studentCount);

      // Select creator from teachers list
      const creatorTeacher = getRand(teachers, 1)[0];

      // Define date range in 2026 (spread throughout the year)
      const month = Math.floor(Math.random() * 12);
      const startDay = Math.floor(Math.random() * 20) + 1;
      const dateFrom = new Date(2026, month, startDay);
      const dateTo = new Date(2026, month, startDay + Math.floor(Math.random() * 4));

      // status
      const status = statusOptions[i % statusOptions.length];

      newReports.push({
        activityName: activity.name,
        dateFrom,
        dateTo,
        teacherIncharge: selectedTeachers,
        totalStudents: studentCount,
        students: selectedStudents,
        reportContent: activity.content,
        createdBy: {
          username: creatorTeacher.username,
          fullName: creatorTeacher.name
        },
        status,
        editingUnlocked: Math.random() > 0.7,
        media: []
      });
    }

    console.log('Inserting 20 sample reports...');
    await Report.insertMany(newReports);
    console.log('Successfully seeded 20 sample reports with varying users and student data!');

  } catch (error) {
    console.error('Seeding failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
    process.exit(0);
  }
};

seedReports();
