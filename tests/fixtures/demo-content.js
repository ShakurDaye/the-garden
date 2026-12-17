// TEST FIXTURES ONLY. Fictional people, Seeds, circles, notifications and moderation items used by
// the automated tests. Never import this file from src/: a unit test fails if anything in src does.
import { hashPw } from '../../src/lib/auth/password.js';
import { H, NOW } from '../../src/lib/dom.js';

export const USERS = {
  graceinbloom: {
    name: 'Grace Okafor',
    bio: 'Nurse and mom of two, learning to trust Him one early morning at a time.',
    verse: 'Lamentations 3:22–23',
    journey: 'disciple',
    color: '#49654B',
    cover: '#A6B59A',
    testimony: '',
  },
  dreyes: {
    name: 'Daniel Reyes',
    bio: 'Following Jesus since spring. Asking a lot of questions.',
    verse: '2 Corinthians 5:17',
    journey: 'new',
    color: '#7a6a3a',
    cover: '#D9C496',
    testimony:
      'A friend invited me to read the Gospel of John with him. Somewhere around chapter 3 I realized I was not reading about a stranger.',
  },
  miriamhale: {
    name: 'Miriam Hale',
    bio: 'Retired teacher. Tea, Psalms, and a long prayer list.',
    verse: 'Psalm 46:10',
    journey: 'disciple',
    color: '#253E32',
    cover: '#49654B',
    testimony: '',
  },
  sampark: {
    name: 'Samuel Park',
    bio: 'Youth leader. Coffee. Currently living in the book of Romans.',
    verse: 'Romans 8:28',
    journey: 'disciple',
    color: '#5c4f7a',
    cover: '#A6B59A',
    testimony: '',
  },
  ruthadeyemi: {
    name: 'Ruth Adeyemi',
    bio: 'Writing about grace in ordinary days.',
    verse: 'Psalm 1:3',
    journey: 'disciple',
    color: '#8a4f3a',
    cover: '#D9C496',
    testimony: '',
  },
  pastoreli: {
    name: 'Eli Thompson',
    bio: 'Pastor of a small church plant. Here to encourage you.',
    verse: 'Matthew 11:28',
    journey: 'disciple',
    color: '#2f5566',
    cover: '#253E32',
    testimony: '',
  },
  jonahw: {
    name: 'Jonah Whitfield',
    bio: 'Reading the Gospel of John one chapter a day.',
    verse: 'Psalm 119:105',
    journey: 'new',
    color: '#4b6b2e',
    cover: '#A6B59A',
    testimony: '',
  },
};
/** Shared password for every fictional test account. */
export const DEMO_PASSWORD = 'Garden123!';

/** Fictional demo accounts (simulated sign-in). Passwords are demo-only. Roles come from this data, never from the UI. */
export const DEMO_ACCOUNTS = {
  gardenowner: {
    first: 'Ezra',
    last: 'Stone',
    username: 'gardenowner',
    email: 'owner@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'owner',
    journey: 'disciple',
    bio: 'Founder and Owner of The Garden (demo account).',
    verse: '1 Corinthians 3:6',
  },
  joyadmin: {
    first: 'Joy',
    last: 'Martin',
    username: 'joyadmin',
    email: 'joy@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'administrator',
    journey: 'disciple',
    bio: 'Administrator (demo account).',
    verse: 'Galatians 6:1',
  },
  devlena: {
    first: 'Lena',
    last: 'Ortiz',
    username: 'devlena',
    email: 'lena@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'developer',
    journey: 'disciple',
    bio: 'Developer (demo account).',
    verse: 'Proverbs 3:5–6',
  },
  calebmod: {
    first: 'Caleb',
    last: 'Ward',
    username: 'calebmod',
    email: 'caleb@thegarden.example',
    pw: hashPw(DEMO_PASSWORD),
    role: 'moderator',
    journey: 'disciple',
    bio: 'Community moderator (demo account).',
    verse: 'Ephesians 4:29',
  },
  hannah: {
    role: 'member',
    first: 'Hannah',
    last: 'Brooks',
    username: 'hannah',
    email: 'hannah@example.com',
    pw: hashPw(DEMO_PASSWORD),
    journey: 'disciple',
    bio: 'Small-group leader. Gardener in every sense.',
    verse: 'John 15:5',
  },
  newleaf: {
    role: 'member',
    first: 'Noah',
    last: 'Lee',
    username: 'newleaf',
    email: 'noah@example.com',
    pw: hashPw(DEMO_PASSWORD),
    journey: 'new',
    bio: 'Brand new to all of this. Glad to be here.',
    verse: '2 Corinthians 5:17',
  },
};
export function sampleSeeds() {
  return [
    {
      id: 's1',
      a: 'graceinbloom',
      cat: 'Scripture',
      ref: 'Lamentations 3:22–23',
      t: 'Read this before my shift this morning and needed it more than I knew. His mercies are new every morning, even the mornings that start at 5am.',
      ts: NOW - 1.2 * H,
      amens: 48,
      replies: [
        {
          id: 'r1',
          a: 'miriamhale',
          t: 'Praying for strength for you and every nurse on shift today.',
          ts: NOW - 1 * H,
        },
      ],
    },
    {
      id: 's2',
      a: 'dreyes',
      cat: 'Seeking Guidance',
      t: "Honest question from someone who's only been following Jesus for a few months: how do you actually start reading the Bible? I opened to Genesis and got lost somewhere in Leviticus. Where did you start?",
      ts: NOW - 2.5 * H,
      amens: 31,
      replies: [
        {
          id: 'r2',
          a: 'sampark',
          t: 'Totally normal! Try the Gospel of John first. It was written so that you might believe (John 20:31). One chapter a day.',
          ts: NOW - 2.2 * H,
        },
        {
          id: 'r3',
          a: 'miriamhale',
          t: 'Mark is short and fast-moving too. And ask questions as you go. That is how we all learn.',
          ts: NOW - 2 * H,
        },
        { id: 'r4', a: 'jonahw', to: 'sampark', t: 'Doing exactly this right now. Day 9 of John!', ts: NOW - 1.8 * H },
      ],
    },
    {
      id: 's3',
      a: 'miriamhale',
      cat: 'Prayer Request',
      ref: 'Philippians 4:6–7',
      t: 'Please pray for my sister Anne, who starts chemotherapy on Thursday. Praying for peace for her and wisdom for her doctors. Thank you, Garden family.',
      ts: NOW - 4 * H,
      amens: 112,
      replies: [{ id: 'r5', a: 'pastoreli', t: 'Praying for Anne by name this evening.', ts: NOW - 3.5 * H }],
    },
    {
      id: 's4',
      a: 'pastoreli',
      cat: 'Encouragement',
      ref: 'Matthew 11:28',
      t: "If you missed your quiet time today, you haven't missed God. He isn't keeping score. He's inviting you back. Sit with Him for five minutes tonight.",
      ts: NOW - 6 * H,
      amens: 203,
      replies: [],
    },
    {
      id: 's5',
      a: 'ruthadeyemi',
      cat: 'Testimony',
      img: { svg: 'river' },
      t: 'Two years ago I walked into a church for the first time because a coworker invited me to a potluck. This morning I was baptized. God used a casserole and a kind invitation to change my life.',
      ts: NOW - 9 * H,
      amens: 340,
      replies: [
        {
          id: 'r6',
          a: 'graceinbloom',
          t: 'This made me cry happy tears. Welcome to the family, Ruth!',
          ts: NOW - 8 * H,
        },
      ],
    },
    {
      id: 's6',
      a: 'sampark',
      cat: 'Bible Discussion',
      t: "Our youth group is studying Romans 8 this month. What stands out to you most in this chapter? For me it's verse 1. 'No condemnation' still stops me in my tracks.",
      ts: NOW - 14 * H,
      amens: 76,
      replies: [],
    },
    {
      id: 's7',
      a: 'graceinbloom',
      cat: 'Praise Report',
      t: "Praise report: my son's surgery went well and he's home resting. Thank you to everyone who prayed this week.",
      ts: NOW - 20 * H,
      amens: 189,
      replies: [],
    },
    {
      id: 's8',
      a: 'jonahw',
      cat: 'Reflection',
      ref: 'John 9:25',
      t: "Day 9 of reading John. The man born blind: 'one thing I know, that, whereas I was blind, now I see.' That's my whole story right there.",
      ts: NOW - 26 * H,
      amens: 95,
      replies: [],
    },
    {
      id: 's9',
      a: 'miriamhale',
      cat: 'Scripture',
      ref: 'Psalm 1:3',
      img: { svg: 'tree' },
      t: 'The old oak by our church has seen eighty winters. Roots first, then fruit, in its season.',
      ts: NOW - 31 * H,
      amens: 150,
      replies: [],
    },
  ].map((s) => ({
    sharesN: Math.floor(s.amens / 9),
    status: 'live',
    ...s,
  }));
}
export const CIRCLES = [
  {
    id: 'c1',
    name: 'Morning Prayer Circle',
    kind: 'Prayer group',
    members: 128,
    color: '#49654B',
    icon: 'PrayingHandsIcon',
    about: 'Weekday mornings at 6:30. Bring your requests and your coffee.',
    ann: 'This week we are praying through Psalm 23, one verse each morning.',
  },
  {
    id: 'c2',
    name: 'Romans Road Study',
    kind: 'Group Bible study',
    members: 42,
    color: '#253E32',
    icon: 'study',
    about: 'A 16-week walk through Romans. Thursdays, 7pm Eastern.',
    ann: 'Week 6: Romans 8. Read it twice before Thursday.',
  },
  {
    id: 'c3',
    name: 'New Roots',
    kind: 'New believers',
    members: 86,
    color: '#8a7339',
    icon: 'sprout',
    about: 'A gentle place for new believers to ask anything.',
    ann: 'Q&A night: "What is baptism, and should I be baptized?"',
  },
  {
    id: 'c4',
    name: 'Mothers in the Word',
    kind: 'Topic discussion',
    members: 61,
    color: '#8a4f3a',
    icon: 'book',
    about: 'Short daily readings for busy mornings and long nights.',
    ann: 'New reading plan starts Monday: Proverbs 31 and beyond.',
  },
  {
    id: 'c5',
    name: 'Morning Watch',
    kind: 'Accountability group',
    members: 24,
    color: '#2f5566',
    icon: 'shield',
    about: 'Small accountability groups of 3 to 5 who check in weekly.',
    ann: 'Group sign-ups for January are open.',
  },
  {
    id: 'c6',
    name: 'Grief & Hope',
    kind: 'Support and prayer',
    members: 39,
    color: '#5c4f7a',
    icon: 'devo',
    about: 'For those walking through loss, with gentleness and hope.',
    ann: 'Shared prayer time this Sunday at 4pm Eastern.',
  },
];
/** Sample notifications for the test accounts. */
export const sampleNotifications = () =>
  ({
    notifs: [
      {
        id: 'n1',
        type: 'follow',
        to: 'hannah',
        from: 'graceinbloom',
        text: 'added you to her Connections',
        ts: NOW - 0.5 * H,
        read: false,
      },
      {
        id: 'n2',
        type: 'mention',
        to: 'hannah',
        from: 'sampark',
        text: 'mentioned you in a Bible Discussion: "Would love to hear what you think about Romans 8."',
        ts: NOW - 3 * H,
        read: false,
        seed: 's6',
      },
      {
        id: 'n3',
        type: 'circle',
        to: 'hannah',
        from: 'c1',
        text: 'Morning Prayer Circle posted an announcement: praying through Psalm 23 this week.',
        ts: NOW - 7 * H,
        read: false,
      },
      {
        id: 'n4',
        type: 'mod',
        to: 'hannah',
        text: 'The Community Guidelines were updated. Take a moment to review them.',
        ts: NOW - 30 * H,
        read: true,
      },
    ],
  }).notifs;

/** Sample moderation queue, statuses and violation counts. */
export const sampleModeration = () => ({
  modQueue: [
    {
      id: 'q1',
      src: 'AI-flagged',
      a: 'promo_bot_77',
      t: 'Buy 1,000 followers now and grow your ministry FAST!!! http://example.invalid',
      reason: 'Spam / scam link',
      state: 'pending',
    },
    {
      id: 'q2',
      src: 'User report',
      a: 'stormcloud',
      t: "You're an idiot if you actually believe that.",
      reason: 'Harassment',
      state: 'pending',
    },
    {
      id: 'q3',
      src: 'AI-flagged',
      a: 'tiredmama',
      t: 'I struggle with anger and I hate how I talk to my kids lately. Please pray for me.',
      reason: 'Possible hostile language (likely false positive)',
      state: 'pending',
    },
  ],
  modStatuses: { promo_bot_77: 'Active', stormcloud: 'Warned', tiredmama: 'Active' },
  modViolations: { promo_bot_77: 0, stormcloud: 1, tiredmama: 0 },
});

/** The fictional members above as registered accounts (password DEMO_PASSWORD). */
export function memberAccounts() {
  return Object.fromEntries(
    Object.entries(USERS).map(([username, u]) => {
      const [first, ...rest] = u.name.split(' ');
      return [
        username,
        {
          role: 'member',
          username,
          first,
          last: rest.join(' '),
          email: `${username}@example.test`,
          pw: hashPw(DEMO_PASSWORD),
          journey: u.journey,
          bio: u.bio,
          verse: u.verse,
          testimony: u.testimony,
        },
      ];
    }),
  );
}

/** Personal sample data for a test account: prayers, connections, goals, a saved verse and a circle. */
export function samplePersonalData() {
  return {
    prayers: [
      {
        id: 'p1',
        kind: 'Prayer',
        title: 'For Anne’s treatment',
        body: 'Lord, give Anne peace this week and give her doctors wisdom.',
        ts: NOW - 20 * H,
        answered: false,
      },
      {
        id: 'p2',
        kind: 'Answered',
        title: 'Job interview',
        body: 'Prayed for weeks about the new role. Got the call today. Thank You, Lord.',
        ts: NOW - 5 * 24 * H,
        answered: true,
      },
    ],
    follows: ['graceinbloom', 'pastoreli'],
    goals: [
      { id: 'g1', t: 'Read one chapter a day', done: false },
      { id: 'g2', t: 'Memorize Psalm 119:105', done: false },
    ],
    savedVerses: ['Psalm 46:10'],
    circles: ['c1'],
  };
}
