// Static lists plus the built-in sample listings.

export const INTERESTS = ['Environment', 'Animals', 'Health & Medicine', 'STEM', 'Education & Tutoring', 'Arts & Music',
  'Community Service', 'Sports & Fitness', 'Technology & Coding', 'Business', 'Law & Government', 'Writing & Media',
  'Hunger & Housing', 'Seniors', 'Culture & Faith'];

export const AMBITIONS = ['Healthcare', 'Engineering', 'Software', 'Teaching', 'Science & Research', 'Law & Policy',
  'Business & Startups', 'Art & Design', 'Journalism & Media', 'Environment', 'Veterinary', 'Public Service'];

export const TYPES = [['volunteer', 'Volunteer'], ['internship', 'Internship'], ['event', 'Event'], ['leadership', 'Leadership']];
export const GRADES = ['9th grade', '10th grade', '11th grade', '12th grade', 'College', 'Other'];

// [name, lat, lng] — a short offline list; ZIP lookup and "use my location" cover everywhere else.
export const CITIES = [
  ['Bradenton, FL', 27.4989, -82.5748], ['Sarasota, FL', 27.3364, -82.5307], ['Tampa, FL', 27.9506, -82.4572],
  ['St. Petersburg, FL', 27.7676, -82.6403], ['Orlando, FL', 28.5383, -81.3792], ['Jacksonville, FL', 30.3322, -81.6557],
  ['Miami, FL', 25.7617, -80.1918], ['Tallahassee, FL', 30.4383, -84.2807], ['Gainesville, FL', 29.6516, -82.3248],
  ['Atlanta, GA', 33.749, -84.388], ['Charlotte, NC', 35.2271, -80.8431], ['Nashville, TN', 36.1627, -86.7816],
  ['New Orleans, LA', 29.9511, -90.0715], ['Houston, TX', 29.7604, -95.3698], ['Dallas, TX', 32.7767, -96.797],
  ['Austin, TX', 30.2672, -97.7431], ['Phoenix, AZ', 33.4484, -112.074], ['Denver, CO', 39.7392, -104.9903],
  ['Los Angeles, CA', 34.0522, -118.2437], ['San Francisco, CA', 37.7749, -122.4194], ['San Diego, CA', 32.7157, -117.1611],
  ['Seattle, WA', 47.6062, -122.3321], ['Chicago, IL', 41.8781, -87.6298], ['Detroit, MI', 42.3314, -83.0458],
  ['Columbus, OH', 39.9612, -82.9988], ['Pittsburgh, PA', 40.4406, -79.9959], ['Philadelphia, PA', 39.9526, -75.1652],
  ['Washington, DC', 38.9072, -77.0369], ['New York, NY', 40.7128, -74.006], ['Boston, MA', 42.3601, -71.0589],
];

const day = 86400000;
function at(daysAhead, hour, mins = 0) {
  const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(hour, mins, 0, 0); return d;
}
const iso = (d) => d.toISOString();

/**
 * Sample listings. Organizations are made up and every one is flagged `sample: true`
 * so the app labels them honestly. Dates are generated relative to today so they never go stale.
 * Locations are around Bradenton / Sarasota, FL (plus a few remote ones).
 */
export function sampleOpportunities() {
  const L = (name, address, lat, lng) => ({ name, address, lat, lng });
  const ev = (n, h, len = 3) => ({ start: iso(at(n, h)), end: iso(at(n, h + len)) });
  const list = [
    { id: 's-beach', title: 'Beach & Estuary Cleanup', org: 'Sample · Shoreline Stewards', type: 'volunteer',
      desc: 'Pick up debris along the shoreline, sort what you find and log it for a citizen-science dataset. Gloves, bags and grabbers are provided; bring water and a hat.',
      interests: ['Environment', 'Community Service'], careers: ['Environment', 'Science & Research'], ...ev(6, 8), hours: 3, spots: 40,
      place: L('Coquina Beach', 'Anna Maria Island, FL', 27.4486, -82.7041), requirements: 'Closed-toe shoes. Under 18 needs a signed waiver.' },
    { id: 's-pantry', title: 'Weekend Food Pantry Helper', org: 'Sample · Riverside Food Pantry', type: 'volunteer',
      desc: 'Sort donations, pack boxes and greet neighbors at a weekly distribution. A steady, hands-on way to log service hours.',
      interests: ['Hunger & Housing', 'Community Service'], careers: ['Public Service', 'Healthcare'], slots: [{ day: 'sat', part: 'morning' }], hours: 3, spots: 12,
      place: L('Riverside Community Hall', '1200 Riverside Dr, Palmetto, FL', 27.5214, -82.5723), requirements: 'Ages 14+.' },
    { id: 's-shelter', title: 'Animal Shelter Dog Walker', org: 'Sample · Second Chance Animal Rescue', type: 'volunteer',
      desc: 'Walk and socialize adoptable dogs, help with kennel cleaning and photograph animals for adoption listings.',
      interests: ['Animals'], careers: ['Veterinary', 'Science & Research'], slots: [{ day: 'sat', part: 'afternoon' }, { day: 'sun', part: 'afternoon' }, { day: 'wed', part: 'evening' }], hours: 2, spots: 8,
      place: L('Second Chance Rescue', '4500 Tamiami Trail, Bradenton, FL', 27.4452, -82.5201), requirements: 'Orientation required on your first visit.' },
    { id: 's-tutor', title: 'Elementary Reading Buddy', org: 'Sample · Palm Library Literacy Program', type: 'volunteer',
      desc: 'Read one-on-one with a K–3 student after school. Training and book list provided.',
      interests: ['Education & Tutoring', 'Writing & Media'], careers: ['Teaching'], slots: [{ day: 'tue', part: 'afternoon' }, { day: 'thu', part: 'afternoon' }], hours: 1.5, spots: 15,
      place: L('Palm Branch Library', '8700 Manatee Ave W, Bradenton, FL', 27.4989, -82.6355), requirements: 'Background screening for ages 16+.' },
    { id: 's-coderdojo', title: 'Teach Kids to Code (Scratch)', org: 'Sample · Bay Code Club', type: 'volunteer',
      desc: 'Help middle-schoolers build their first games in Scratch. You do not need to be an expert, just patient and curious.',
      interests: ['Technology & Coding', 'Education & Tutoring', 'STEM'], careers: ['Software', 'Engineering', 'Teaching'], ...ev(9, 10, 2), hours: 2, spots: 10,
      place: L('Makerspace on Main', '55 Main St, Sarasota, FL', 27.3366, -82.5398), requirements: 'Bring a laptop if you have one.' },
    { id: 's-hospital', title: 'Hospital Welcome Desk Volunteer', org: 'Sample · Bayfront Community Hospital', type: 'volunteer',
      desc: 'Greet visitors, guide families and deliver comfort items. A good first look at a clinical environment.',
      interests: ['Health & Medicine', 'Community Service'], careers: ['Healthcare'], slots: [{ day: 'mon', part: 'afternoon' }, { day: 'wed', part: 'afternoon' }, { day: 'sat', part: 'morning' }], hours: 4, spots: 6,
      place: L('Bayfront Community Hospital', '1 Medical Plaza, Sarasota, FL', 27.3417, -82.5512), requirements: 'Ages 16+. Immunization records and a short interview.' },
    { id: 's-intern-lab', title: 'Summer Marine Lab Research Intern', org: 'Sample · Gulf Marine Research Lab', type: 'internship',
      desc: 'Assist scientists with water sampling, data entry and specimen care. Eight weeks, part-time, with a closing poster session.',
      interests: ['Environment', 'STEM', 'Animals'], careers: ['Science & Research', 'Environment'], slots: [{ day: 'tue', part: 'morning' }, { day: 'thu', part: 'morning' }], hours: 16, spots: 4,
      place: L('Gulf Marine Research Lab', '600 Harbor Rd, Sarasota, FL', 27.3139, -82.5714), requirements: 'Rising juniors and seniors. Short application and a teacher reference.',
      deadline: iso(at(21, 23, 59)) },
    { id: 's-intern-web', title: 'Web Design Intern', org: 'Sample · Harbor Print & Web Studio', type: 'internship',
      desc: 'Help a small studio update client sites, design social graphics and test accessibility. Mentorship included.',
      interests: ['Technology & Coding', 'Business', 'Arts & Music'], careers: ['Software', 'Art & Design', 'Business & Startups'], slots: [{ day: 'mon', part: 'afternoon' }, { day: 'fri', part: 'afternoon' }], hours: 8, spots: 2,
      place: L('Harbor Print & Web Studio', '310 12th St W, Bradenton, FL', 27.4996, -82.5764), requirements: 'Portfolio or a project link.', deadline: iso(at(14, 23, 59)) },
    { id: 's-intern-law', title: 'Courthouse Civics Shadow Program', org: 'Sample · County Bar Association Youth Program', type: 'internship',
      desc: 'Shadow attorneys, sit in on mock trial prep and learn how local government works.',
      interests: ['Law & Government'], careers: ['Law & Policy', 'Public Service'], slots: [{ day: 'wed', part: 'afternoon' }, { day: 'fri', part: 'morning' }], hours: 6, spots: 5,
      place: L('County Judicial Center', '1115 Manatee Ave W, Bradenton, FL', 27.4985, -82.5805), requirements: 'Rising seniors. Essay and a recommendation.', deadline: iso(at(30, 23, 59)) },
    { id: 's-intern-vet', title: 'Veterinary Clinic Assistant (Student)', org: 'Sample · Paws & Claws Veterinary', type: 'internship',
      desc: 'Observe exams, help sanitize rooms and learn the front desk. Great for future vet techs and vets.',
      interests: ['Animals', 'Health & Medicine'], careers: ['Veterinary', 'Healthcare', 'Science & Research'], slots: [{ day: 'sat', part: 'morning' }, { day: 'tue', part: 'afternoon' }], hours: 5, spots: 2,
      place: L('Paws & Claws Veterinary', '2200 Cortez Rd W, Bradenton, FL', 27.4601, -82.6012), requirements: 'Ages 16+; rabies pre-exposure is recommended.' },
    { id: 's-hack', title: 'Student Hackathon Weekend', org: 'Sample · Tampa Bay Hack Night', type: 'event',
      desc: 'Build a project in 24 hours with a team. Mentors, meals and prizes. Beginners welcome.',
      interests: ['Technology & Coding', 'STEM'], careers: ['Software', 'Engineering'], ...ev(18, 9, 24), hours: 24, spots: 120,
      place: L('Innovation Center', '1 Channelside Dr, Tampa, FL', 27.9439, -82.4509), requirements: 'Free. Bring a laptop and charger.' },
    { id: 's-swim', title: 'Learn-to-Swim Assistant', org: 'Sample · Community Aquatics Center', type: 'volunteer',
      desc: 'Help instructors with kids\' beginner swim classes: in the water, safety-minded and encouraging.',
      interests: ['Sports & Fitness', 'Education & Tutoring', 'Community Service'], careers: ['Teaching', 'Public Service'], slots: [{ day: 'sat', part: 'morning' }, { day: 'mon', part: 'evening' }], hours: 2, spots: 6,
      place: L('Community Aquatics Center', '5000 Pool Ln, Bradenton, FL', 27.4731, -82.5412), requirements: 'Comfortable in deep water. CPR training is a plus.' },
    { id: 's-seniors', title: 'Senior Center Tech Helper', org: 'Sample · Sunset Senior Center', type: 'volunteer',
      desc: 'Teach neighbors how to video call family, use a phone and avoid scams. Friendly one-on-one help.',
      interests: ['Seniors', 'Technology & Coding', 'Education & Tutoring'], careers: ['Teaching', 'Software', 'Public Service'], slots: [{ day: 'thu', part: 'afternoon' }, { day: 'fri', part: 'afternoon' }], hours: 2, spots: 8,
      place: L('Sunset Senior Center', '900 Sunset Blvd, Bradenton, FL', 27.4788, -82.5611), requirements: 'Patience required; no experience needed.' },
    { id: 's-art', title: 'Community Mural Day', org: 'Sample · Arts Alliance of the Suncoast', type: 'event',
      desc: 'Paint a block-long mural with local artists. All supplies provided. Wear clothes you can get paint on.',
      interests: ['Arts & Music', 'Community Service'], careers: ['Art & Design'], ...ev(12, 9, 6), hours: 6, spots: 60,
      place: L('Old Main Street Alley', '12 Old Main St, Bradenton, FL', 27.4975, -82.5738), requirements: 'Free. All ages welcome.' },
    { id: 's-student-gov', title: 'Youth Advisory Council Member', org: 'Sample · City Youth Advisory Council', type: 'leadership',
      desc: 'Advise city leaders on youth issues, run a service project and present at a council meeting. Monthly meetings.',
      interests: ['Law & Government', 'Community Service'], careers: ['Public Service', 'Law & Policy'], ...ev(25, 17, 2), hours: 3, spots: 12,
      place: L('City Hall', '101 Old Main St, Bradenton, FL', 27.4981, -82.5731), requirements: 'Application with two short essays.', deadline: iso(at(20, 23, 59)) },
    { id: 's-startup', title: 'Young Founders Pitch Night', org: 'Sample · Suncoast Entrepreneurs Club', type: 'event',
      desc: 'Pitch an idea (or just watch) in front of local founders and get live feedback.',
      interests: ['Business', 'Technology & Coding'], careers: ['Business & Startups'], ...ev(15, 18, 2), hours: 2, spots: 50,
      place: L('Suncoast Coworking', '2001 Ringling Blvd, Sarasota, FL', 27.3354, -82.5436), requirements: 'Free; RSVP encouraged.' },
    { id: 's-remote-write', title: 'Remote Peer Writing Tutor', org: 'Sample · Open Pages Online', type: 'volunteer',
      desc: 'Give friendly feedback on essays from students nationwide, on your own schedule, from home.',
      interests: ['Writing & Media', 'Education & Tutoring'], careers: ['Teaching', 'Journalism & Media'], remote: true, hours: 2, spots: 200,
      requirements: 'Strong writing and 9th grade or above.' },
    { id: 's-remote-translate', title: 'Remote Crisis-Text Translation Helper', org: 'Sample · Global Helpers Network', type: 'volunteer',
      desc: 'Translate short public-health notices into Spanish, Haitian Creole or Portuguese. Work in your own time.',
      interests: ['Health & Medicine', 'Culture & Faith', 'Writing & Media'], careers: ['Healthcare', 'Journalism & Media', 'Public Service'], remote: true, hours: 3, spots: 100,
      requirements: 'Fluent in two languages.' },
    { id: 's-remote-data', title: 'Citizen Science Data Cleaner', org: 'Sample · Open Skies Project', type: 'volunteer',
      desc: 'Classify wildlife camera photos and verify bird sightings online. Every contribution is logged for your hours.',
      interests: ['Environment', 'STEM', 'Animals'], careers: ['Science & Research', 'Environment'], remote: true, hours: 1, spots: 999,
      requirements: 'Just curiosity.' },
    { id: 's-remote-intern', title: 'Virtual Social Media Intern', org: 'Sample · Gulf Coast Nonprofit Hub', type: 'internship',
      desc: 'Plan and design posts for local nonprofits. Weekly check-in, flexible hours, portfolio-ready work.',
      interests: ['Writing & Media', 'Arts & Music', 'Business'], careers: ['Journalism & Media', 'Art & Design', 'Business & Startups'], remote: true, hours: 5, spots: 6,
      requirements: 'Own device and internet.', deadline: iso(at(16, 23, 59)) },
    { id: 's-garden', title: 'Community Garden Work Morning', org: 'Sample · Green Thumb Collective', type: 'volunteer',
      desc: 'Weed, plant and harvest at a neighborhood garden that supplies a nearby pantry.',
      interests: ['Environment', 'Hunger & Housing', 'Community Service'], careers: ['Environment', 'Public Service'], ...ev(3, 8, 3), hours: 3, spots: 20,
      place: L('Green Thumb Garden', '77 Garden Way, Bradenton, FL', 27.4905, -82.5602), requirements: 'Bring water and sunscreen.' },
    { id: 's-build', title: 'Habitat Build Day', org: 'Sample · Neighbors Building Homes', type: 'volunteer',
      desc: 'Help frame, paint and landscape a home for a local family. Training provided on site.',
      interests: ['Hunger & Housing', 'Community Service', 'STEM'], careers: ['Engineering', 'Public Service'], ...ev(10, 8, 7), hours: 7, spots: 25,
      place: L('Build Site', '30 Oak Ave, Sarasota, FL', 27.3569, -82.5342), requirements: 'Ages 16+. Closed-toe shoes.' },
    { id: 's-robotics', title: 'FIRST-style Robotics Mentor Helper', org: 'Sample · Bay Robotics League', type: 'volunteer',
      desc: 'Help younger teams wire, program and drive their robots at a practice day.',
      interests: ['STEM', 'Technology & Coding', 'Education & Tutoring'], careers: ['Engineering', 'Software', 'Teaching'], ...ev(5, 13, 3), hours: 3, spots: 14,
      place: L('Middle School Gym', '2600 School Rd, Lakewood Ranch, FL', 27.3995, -82.4028), requirements: 'Some robotics or coding experience helps.' },
  ];
  return list.map((o) => ({ interests: [], careers: [], slots: [], sample: true, ...o,
    remote: !!o.remote, place: o.place || null, start: o.start || null, end: o.end || null, contact: '' }));
}
