// Everything InteractUp publishes on interactup.in that is not already in a JSON file here.
export const links = {
  whatsapp: 'https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0',
  whatsappNumber: '918383848516',
  linkedin: 'https://www.linkedin.com/company/interactup/',
  instagram: 'https://www.instagram.com/interactup/',
  live: 'https://interactup.in',
  arena: 'https://interactup.in/streak',
}

export const stats = [
  { n: 6000, suffix: '+', label: 'community members across India' },
  { n: 45, suffix: '+', label: 'campus chapters and reach' },
  { n: 120, suffix: '+', label: 'public speaking and debate showcases' },
  { n: 13, suffix: '', label: 'programmes under one roof' },
]

export const intro =
  'A 100% free global public speaking and leadership community built for students across every discipline (Engineering, Medical, Law, Management, Commerce, Arts and Sciences), working professionals and founders to conquer stage fear, master impromptu speaking and debates, execute live industry projects, and connect worldwide.'

export type Group = 'soft' | 'hard' | 'exec' | 'community'
export const groups: { id: Group; name: string; original: string; line: string }[] = [
  { id: 'soft', name: 'Speak', original: 'Soft Skills & Stage', line: 'Lose the stage fear.' },
  { id: 'hard', name: 'Learn', original: 'Hard Skills & Careers', line: 'Get sharper every week.' },
  { id: 'exec', name: 'Build', original: 'Execution & Startups', line: 'Do it for real.' },
  { id: 'community', name: 'Belong', original: 'Wellness & Global', line: 'Find your people.' },
]

type Action = { label: string; href: string }
export type Programme = { id: string; name: string; short: string; group: Group; tag: string; desc: string; details?: string[]; actions: Action[] }
export const programmes: Programme[] = [
  { id: 'core', name: 'Core Student Community', short: 'Core Community', group: 'soft', tag: 'Mock interviews and contests', desc: 'Mock interviews, national speaking competitions, and peer learning across every academic stream to build real-world confidence.', actions: [{ label: 'Join on WhatsApp', href: links.whatsapp }] },
  { id: 'fluency', name: 'Fluency & Weekend Sessions', short: 'Fluency', group: 'soft', tag: 'Soft and interpersonal skills', desc: 'Weekly certified fluency batches, impromptu debates, and interpersonal skill circles designed to eliminate stage fear. 100% free.', details: ['fluency-sessions', 'weekend-sessions'], actions: [{ label: 'Apply for a fluency batch', href: 'https://forms.gle/SZy3e6jAoV2F4b1NA' }, { label: 'Join weekend sessions', href: links.whatsapp }] },
  { id: 'theatre', name: 'Theatre Group', short: 'Theatre', group: 'soft', tag: 'Stage acting and expression', desc: 'Expressive stage acting, storytelling, and scriptwriting collectives that build vocal projection and natural stage presence.', details: ['theatre-group'], actions: [{ label: 'Join the theatre collective', href: 'https://forms.gle/PW6s6u4vn4RMKpxs8' }] },
  { id: 'professionals', name: 'InteractUp Professionals', short: 'Professionals', group: 'hard', tag: 'Networking and career moves', desc: 'Cross-industry networking meetups where working professionals and leaders share job opportunities, referrals, transitions, and insights.', actions: [{ label: 'City meetups', href: 'https://forms.gle/VrsZXdP883nYTSEh6' }, { label: 'Corporate chapters and referrals', href: 'https://forms.gle/LbWEk6DzjZNLBHP2A' }] },
  { id: 'nutrients', name: 'Mind Nutrients', short: 'Mind Nutrients', group: 'hard', tag: 'Valuations, AI and strategy', desc: 'Invite-only peer sessions teaching hard skills including financial valuations, latest AI updates, AI tools, and practical business strategy.', details: ['mind-nutrients'], actions: [{ label: 'Apply for an invite', href: 'https://forms.gle/HPDf9FKAobU9k91t7' }] },
  { id: 'inspiretalk', name: 'InspireTalk (Leadership)', short: 'InspireTalk', group: 'hard', tag: 'Leaders and founders', desc: 'Exclusive speaker sessions where industry leaders, VPs, and founders share candid execution playbooks and career lessons.', actions: [{ label: 'Hear about the next talk', href: links.whatsapp }] },
  { id: 'linkedin', name: 'LinkedIn Personal Branding', short: 'LinkedIn', group: 'hard', tag: 'Profile and audience growth', desc: 'Structured profile optimization, organic LinkedIn reach growth, CV reviews, and collaborative professional visibility.', details: ['linkedin-branding'], actions: [{ label: 'Get lifetime access', href: 'https://lnkd.in/dD9iUi76' }] },
  { id: 'live-projects', name: 'Live Projects', short: 'Live Projects', group: 'exec', tag: 'Audits, research and corporate', desc: 'Multi-city industry assignments including stock audits, mystery and fixed asset audits, market research, and direct corporate collaborations.', actions: [{ label: 'See the project tracks', href: '/partners' }] },
  { id: 'blueprint', name: 'Blueprint Syndicate', short: 'Blueprint', group: 'exec', tag: 'Build and test new ideas', desc: 'Collaborative innovation syndicate where builders design business models, prototype concepts, and test new ideas live.', details: ['blueprint-syndicate'], actions: [{ label: 'Apply as a partner', href: 'https://forms.gle/HYiU5XBBmQqhFTzx6' }] },
  { id: 'startup', name: 'Start-Up Group', short: 'Start-Up', group: 'exec', tag: 'Funding expos and summits', desc: 'Founder ecosystem connecting early-stage startups with funding expos, venture capital pathways, pitch arenas, and business exposure.', details: ['startup-group'], actions: [{ label: 'Join the Start-Up Group', href: "https://wa.me/918383848516?text=Hi!%20I'm%20interested%20in%20joining%20the%20InteractUp%20Start-Up%20Group." }, { label: 'Submit a pitch deck', href: 'https://forms.gle/HYiU5XBBmQqhFTzx6' }] },
  { id: 'connect', name: 'Connect Circle', short: 'Connect Circle', group: 'community', tag: 'Friendships and wellbeing', desc: 'Warm, supportive peer circles where strangers become real friends, helping members beat stress, isolation, and loneliness.', details: ['connect-circle'], actions: [{ label: 'Join a circle', href: 'https://forms.gle/EJ5njy2RpcLyCZdo7' }] },
  { id: 'social', name: 'InteractUp Social', short: 'Social', group: 'community', tag: 'Schools and community care', desc: 'Grassroots social welfare drives across schools and local communities delivering education support and civic impact.', details: ['interactup-social'], actions: [{ label: 'Volunteer with Social', href: links.whatsapp }] },
  { id: 'international', name: 'InteractUp International', short: 'International', group: 'community', tag: 'Global delegates and summits', desc: 'Monthly international youth conferences uniting delegates across countries for global dialogue, summits, and cross-border exchanges.', actions: [{ label: 'Ask about the next meet', href: links.whatsapp }] },
]

export const startupGuide = [
  ['MVP testing', 'Launch a functional, simple mockup of your business to the community.'],
  ['Co-founder matchmaking', 'Interconnect with peers across engineering, medicine, law, design, and business who complement your operating qualities.'],
  ['Venture pitching', 'Share outlines and pitch files inside safe weekend showcases.'],
]
export const nutrientsGuide = {
  how: 'Every week, groups of 6-7 student builders pick complex modern topics (AI workflows, policy and law, healthcare/tech systems, strategy, valuation) to study independently and then teach in 10 minutes.',
  points: ['Refines rapid thought structuring under strict timers.', 'Accelerates upskilling by teaching others what you learn.', 'Builds lasting, zero-jealousy professional networks.'],
}

export const promises = [
  { who: 'Students', title: 'Leadership, careers and real execution', text: 'Leadership skills, future-ready skills, CV building and interview crack prep, live projects, internships, freelancing opportunities, volunteering opportunities, and resource materials with the latest AI updates.' },
  { who: 'Working professionals', title: 'Domain circles, wealth and meetups', text: 'Online and offline professional networking meetups, domain-specific communities across Engineering, Medical, Law, Management, Finance and Tech, a Saving and Investment Community, plus additional project and freelancing opportunities.' },
  { who: 'Startups and builders', title: 'Funding, summits and a global testing ground', text: 'Funding opportunities, latest ecosystem exposure, startup summits, business exposure and meetups, pitching competitions, plus a testing ground where new ideas are tried and tested internationally and by interested builders.' },
]

export const hubs = ['Delhi NCR', 'Mumbai', 'Bengaluru', 'Pune', 'Kolkata']
export const tracks = [
  { id: 'mystery', name: 'Mystery Audit', past: true, team: 'Pan-India Multidisciplinary Cohort', short: 'Pan-India store, branch and customer experience audits', text: 'On-ground customer experience evaluations, branch service-quality checks, and compliance reporting executed seamlessly across multiple Indian cities by trained student and campus observers.' },
  { id: 'asset', name: 'Fixed Asset Audit', past: true, team: 'Pan-India Audit & Operations Taskforce', short: 'Physical asset verification, tagging and location reconciliation', text: 'Physical asset verification, asset tagging, serial reconciliation, and branch condition reporting executed across distributed corporate offices, clinics, and retail locations.' },
  { id: 'stock', name: 'Stock Audit', past: true, team: 'Trained Pan-India Field Audit Teams', short: 'Warehouse and retail physical inventory verification', text: 'Physical inventory counting, SKU-level reconciliation, expiry/damage checks, and warehouse verification conducted across regional hubs with disciplined reporting.' },
  { id: 'research', name: 'Pan-India Market & Youth Research', past: false, team: '45+ Campus Research Network', short: 'Primary field surveys, retail checks and youth consumer insights', text: 'Structured primary field surveys, retail shelf-checks, competitor benchmarking, and authentic Gen-Z / campus consumer insights gathered across Tier-1, Tier-2 and Tier-3 cities.' },
  { id: 'activation', name: 'Campus Activation & Youth Awareness', past: false, team: 'National Corporate & Skill Teams', short: '45+ campus outreach, product launches and brand awareness drives', text: 'High-trust youth awareness campaigns, campus ambassador sprints, product sampling, and interactive workshops reaching 6,000+ community members across premier Indian colleges.' },
  { id: 'corporate', name: 'Managed Corporate Competitions', past: false, team: 'Turnkey Competition Operations', short: 'Custom corporate collaborations, case leagues and managed competitions', text: 'End-to-end execution of flagship national case challenges, pitch battles, and talent scouting contests, from problem design and campus outreach to industry jury panels.' },
]

export const collegeBenefits = [
  ['Campus Competitions', 'Skill and leadership', 'Structured campus competitions built to cultivate soft skills, leadership, and future-leader readiness for students across every academic discipline.'],
  ['Research & Development Integration', 'Campus R&D', 'InteractUp continuously researches new skill workflows; campus management can collaborate in R&D and deploy proven student-support techniques on campus.'],
  ['Campus Live Projects', 'Campus impact', 'Industry live projects brought directly to campus, tailored to campus requirements for measurable student impact and elevated campus visibility.'],
  ['Campus Internships', 'Career pathways', 'Curated internship pathways aligned to campus schedules and student specializations across Engineering, Medical, Law, Management, Commerce, and Arts.'],
  ['International Delegation Exposure', 'Global delegates', 'InteractUp International hosts monthly meets with global delegates; selected campus students receive exclusive international delegation opportunities.'],
  ['Campus Immersion Programs', 'Flagship immersions', 'Structured immersion programs, including flagship cohorts like the New Delhi Edition, hosted for partner campuses and student delegates.'],
  ['Many Other Evolving Benefits', 'For partner colleges', 'Many other benefits that come up from time to time, given to and disclosed directly to official partner colleges as new national initiatives, summits, and opportunities roll out.'],
]

export const faq = [
  ['How can I practice public speaking online for free on InteractUp?', 'Start immediately inside our free 30-Second Speaker Booth for instant speaking diagnostics, then join weekly Fluency Batches, Turncoat debates, extempore battles, and InteractUp International meets at zero cost.'],
  ['Can students and working professionals anywhere in the world join?', 'Yes. Alongside 45+ campus chapters across India, InteractUp International hosts online monthly global meets and open speaking cohorts so participants worldwide can speak, network, and collaborate across time zones.'],
  ['How does InteractUp help overcome stage fear and speaking anxiety?', 'InteractUp pairs supportive peer-led Connect Circles with progressive live speaking rounds (JAM, Debate, Mock Press, Storytelling, Theatre) and instant pace and filler-word feedback so hesitant talkers build real stage presence step by step.'],
  ['How can universities or companies partner with InteractUp?', 'Universities can launch an official InteractUp College Chapter for competitions, skill research, internships, and international delegations, while companies collaborate on national events, youth engagement, market research, and Pan-India live audits.'],
]

export const announcements = [
  { date: 'May 2026', tag: 'Active slots', title: "Mrs. Shukla's Fluency Chapters: Mon/Wed Slots Open", text: 'Mrs. Shweta Shukla has opened 2 remaining slot allocations for the intensive impromptu speaking and operations coaching batches. Batch sizes are strictly capped at 4 people to maximize diagnostics.', action: { label: 'Ask for a slot', href: 'https://forms.gle/SZy3e6jAoV2F4b1NA' } },
  { date: 'May 2026', tag: 'Community update', title: 'Connect Circle: City Chapter Bangalore Meetup', text: 'Announcing the offline Bangalore Chapter mixer for students and professionals across all streams next weekend. Exchange zero-ego referrals, share CV diagnostics, and build real human support chapters.', action: { label: 'Request an invite', href: links.whatsapp } },
  { date: 'May 2026', tag: 'Global achievement', title: 'InteractUp Crosses 5,000 Confident Builders', text: 'We are thrilled to celebrate reaching 5,000 active members in our virtual community! Together, we have solved over 400 business casing outlines and helped 300+ students conquer stage anxiety.' },
]

export const committeeBenefits = [
  ['Official Executive Offer Letter', 'Authenticated appointment letter on formal InteractUp corporate stationery certifying your tenure, executive role, and community credentials.'],
  ['Certificate of Tenure Completion', 'Formal institutional accreditation awarded upon successful conclusion of your official executive tenure with a verifiable verification code.'],
  ['Letter of Recommendation (LOR)', 'Bespoke executive reference letter signed by Founders and Board of Directors for university admissions, venture grants, and leadership roles. Authored strictly based on your performance, initiative, and appreciation standing during tenure.'],
  ['InteractUp Executive Alum Guild', 'Lifetime VIP access to our closed executive alumni directory, senior corporate mentors, venture capital syndicates, and private alumni mixers worldwide.'],
  ['Board Share & 20-Year Profit Endowment', 'Receive annual financial distributions for 20 years post-tenure from the Sovereign Board Fund. Payout allocation is calculated based on net appreciation points, leadership tenure, and zero-infraction standing.'],
  ['Community Fund', 'Every year, a dedicated Community Fund is built across the tenure. All the amount collected in the Community Fund throughout the whole year is distributed at the end of tenure to the members in the exact ratio of their contribution.'],
  ['Many More Sovereign Privileges', 'Classified institutional benefits, founder grants, speaker fellowships, and private global roundtables will be unsealed as milestones are conquered.'],
]

export const quiz = {
  profile: { q: 'Who are you right now?', options: [['student', 'Undergraduate student', 'All streams and disciplines'], ['mba-ca', 'Postgraduate or specialised degree', 'Any field'], ['founder', 'Early-stage founder', 'Or entrepreneur'], ['corporate', 'Working professional', 'General corporate'], ['artist', 'Writer, actor or artist', 'Creative work']] },
  priority: { q: 'What do you want most?', options: [['speaking', 'Speak without fear', 'Impromptu speaking, stage fear and fluency'], ['branding', 'Get noticed', 'Personal branding and LinkedIn networks'], ['friendship', 'Real friends', 'Mental wellness and support'], ['casing', 'Think sharper', 'Problem-solving, casework and analytical skills'], ['pitching', 'Raise money for an idea', 'Pitching startups and venture funding']] },
  commitment: { q: 'How much time can you give?', options: [['weekly', 'Every week', 'Active weekly meetings'], ['flexible', 'Every other week', 'Workshops and panels'], ['casual', 'Some weekends', 'Debates and open DMs']] },
} as const

export const immersion = {
  lead: 'InteractUp partners with universities and colleges to deliver customizable, multi-day immersion programmes in New Delhi, combining live market challenges, strategic mind games, and structured behavioural observation.',
  facts: [['Duration', '2 to 7 days, flexible'], ['Cohort size', '20+ students'], ['Location', 'New Delhi'], ['Starting from', '₹3,000 per student per day']],
  rate: 3000,
  cycle: [['Applied simulation', 'Students navigate ambiguous briefs, live markets, and constrained resources.'], ['Facilitated debrief', 'External trainers dissect decision-making, biases, and team dynamics after each round.'], ['360° observation', 'Continuous tracking of leadership, composure, and analytical clarity beyond grades.'], ['Faculty insights', 'Partner institutions receive a qualitative cohort summary of strengths and growth areas.']],
  competencies: ['Leadership & Decision-Making', 'Teamwork & Collaboration', 'Critical Thinking & Logic', 'Communication & Negotiation', 'Creativity & Innovation', 'Adaptability & Composure', 'Entrepreneurial Initiative', 'Analytical & Data Reasoning', 'Digital & Technical Fluency', 'Ethical Judgement', 'Executive Stage Presence', 'Crisis & Resource Management'],
  arenas: [['Personality & Leadership Workshops', 'Expert-led sessions with external trainers focused on self-awareness and executive presence.'], ['AdMack', 'Transform an unexpected product brief into a persuasive, high-impact advertising campaign.'], ['Business Pitch', 'Convert a raw concept into a structured, defensible business pitch under time constraints.'], ['The Spotlight Arena & Creative Showdown', 'Spontaneous public speaking on stage alongside unconventional team execution challenges.']],
  credits: { text: 'Participants are observed across behavioural dimensions beyond classroom exams. Performance across every round earns InteractUp Credits, our exclusive fictional currency driving strategic resource allocation, accountability, and final honours.', list: ['Leadership & Ownership', 'Confidence & Expression', 'Initiative & Risk-Taking', 'Emotional Intelligence', 'Negotiation & Tact', 'Pressure Decisions', 'Team Accountability', 'Final Standings & Awards'] },
  market: { text: 'Teams receive a starting seed amount and are challenged to multiply its value through real-world tasks in a live market environment, applying unit economics, customer discovery, technical problem-solving, and live negotiation.', list: ['Entrepreneurial Opportunity Spotting', 'Quantitative Pricing & Margins', 'Live Stakeholder Negotiation', 'Resource & Capital Optimisation', 'Customer & Market Discovery', 'Digital & Pitch Analytics'] },
  evenings: [['Live singer and jamming', 'Invited artist performance followed by an interactive student sing-along.'], ['Open-stage showcase', 'Informal platform for student expression and cross-team bonding.'], ['Grand finale and awards', 'Recognition of standout performers and InteractUp Credit honours.']],
  after: [['International Youth Summit (Dec Edition)', 'Global themes, discussions, and cross-university collaboration.'], ["Special Winners' Arena", 'Top performers compete alongside winners from other InteractUp platforms.']],
  covered: ['Student accommodation arrangements', 'Meals throughout the programme', 'Structured immersion & market challenges', 'Expert-led workshops & facilitators', 'Behavioural tracking & InteractUp Credits', 'Curated mind games & technical sprints', 'Guided Delhi sightseeing itinerary', 'On-ground coordination & all materials'],
  outcomes: ['Stronger confidence & public communication', 'Practical teamwork & leadership', 'Sharper analytical decision-making', 'Adaptability in unfamiliar environments', 'Entrepreneurial & quantitative thinking', 'Clear awareness of personal strengths', 'Cross-campus & metropolitan exposure', 'Access to future summits & arenas'],
}
