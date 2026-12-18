// @ts-check
/**
 * Curated platform content: New Believer lessons, reading plans, devotionals, FAQ, study topics
 * and daily encouragement. This is intentional spiritual content, not demonstration data.
 *
 * Status: written for the preview and AWAITING OWNER APPROVAL. Before public launch each item
 * should be reviewed and approved (see docs/beta-launch.md). Scripture is quoted from the King
 * James Version (public domain) and must never be invented or altered.
 */
import { VTEXT } from './scripture.js';

export const LESSONS = [
  {
    id: 'jesus',
    t: 'Who is Jesus Christ?',
    s: 'Jesus is the eternal Son of God who became a man, lived without sin, died on the cross for our sins, and rose again on the third day. Christians follow Him not as a distant teacher but as the living Lord who knows them by name.',
    v: [
      [
        'John 1:14',
        'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.',
      ],
      [
        'John 14:6',
        'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.',
      ],
    ],
  },
  {
    id: 'salvation',
    t: 'Understanding salvation',
    s: 'Salvation means being rescued from sin and brought into a restored relationship with God. It is received by trusting in Jesus, who He is and what He has done, rather than earned by our effort.',
    v: [
      [
        'John 3:16',
        'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
      ],
      [
        'Romans 10:9',
        'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.',
      ],
    ],
  },
  {
    id: 'grace',
    t: 'Understanding grace',
    s: 'Grace is God’s undeserved kindness. We do not come to God because we have cleaned ourselves up; He welcomes us and then grows us.',
    v: [
      [
        'Ephesians 2:8–9',
        'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: Not of works, lest any man should boast.',
      ],
    ],
  },
  {
    id: 'forgiveness',
    t: 'Understanding forgiveness',
    s: 'Through Jesus, God fully forgives those who confess their sin to Him. Having been forgiven, we are invited to forgive others.',
    v: [
      [
        '1 John 1:9',
        'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.',
      ],
      [
        'Colossians 3:13',
        'Forbearing one another, and forgiving one another, if any man have a quarrel against any: even as Christ forgave you, so also do ye.',
      ],
    ],
  },
  {
    id: 'pray',
    t: 'How to pray',
    s: 'Prayer is simply talking with God: praising Him, thanking Him, confessing, and asking. There is no special vocabulary required. Jesus gave a model prayer to help us begin.',
    v: [
      ['Matthew 6:9', 'After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.'],
      ['Philippians 4:6–7', VTEXT['Philippians 4:6–7']],
    ],
  },
  {
    id: 'read',
    t: 'How to read the Bible',
    s: 'Start small and steady: one chapter a day from a Gospel such as John or Mark. Read slowly, ask what it shows you about God, and talk to Him about it.',
    v: [
      ['Psalm 119:105', VTEXT['Psalm 119:105']],
      [
        '2 Timothy 3:16',
        'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness:',
      ],
    ],
  },
  {
    id: 'spirit',
    t: 'Understanding the Holy Spirit',
    s: 'The Holy Spirit is God present with believers: comforting, teaching, and growing Christlike character in us over time.',
    v: [
      [
        'John 14:26',
        'But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things, and bring all things to your remembrance, whatsoever I have said unto you.',
      ],
      [
        'Galatians 5:22–23',
        'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, Meekness, temperance: against such there is no law.',
      ],
    ],
  },
  {
    id: 'baptism',
    t: 'Understanding baptism',
    s: 'Jesus commanded His followers to be baptized. Baptism is an outward picture of new life in Christ. Talk with a local pastor about taking this step.',
    v: [
      [
        'Matthew 28:19',
        'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:',
      ],
      [
        'Romans 6:4',
        'Therefore we are buried with him by baptism into death: that like as Christ was raised up from the dead by the glory of the Father, even so we also should walk in newness of life.',
      ],
    ],
  },
  {
    id: 'relationship',
    t: 'Building a relationship with God',
    s: 'Like any relationship, it grows through time together: prayer, Scripture, worship, and obedience. Abiding in Christ is the source of growth.',
    v: [['John 15:5', VTEXT['John 15:5']]],
  },
  {
    id: 'church',
    t: 'Finding a church',
    s: 'Faith grows best in community. Look for a church that teaches the Bible clearly, centers on Jesus, and welcomes questions. Visit a few times before deciding.',
    v: [
      [
        'Hebrews 10:24–25',
        'And let us consider one another to provoke unto love and to good works: Not forsaking the assembling of ourselves together, as the manner of some is; but exhorting one another: and so much the more, as ye see the day approaching.',
      ],
      [
        'Acts 2:42',
        'And they continued stedfastly in the apostles’ doctrine and fellowship, and in breaking of bread, and in prayers.',
      ],
    ],
  },
];
export const PLANS = {
  new: [
    { id: 'p-john', n: 'Gospel of John', d: 21 },
    { id: 'p-found', n: 'Foundations of faith', d: 14 },
    { id: 'p-psalm', n: 'Psalms of comfort', d: 7 },
  ],
  disciple: [
    { id: 'p-rom', n: 'Romans', d: 16 },
    { id: 'p-ps30', n: 'Through the Psalms', d: 30 },
    { id: 'p-sermon', n: 'The Sermon on the Mount', d: 7 },
  ],
};
export const DEVOS = [
  {
    id: 'd1',
    t: 'Roots before fruit',
    ref: 'John 15:5',
    body: 'A gardener does not shout at a branch to make it bear fruit. He tends the vine. Jesus does not ask us to manufacture spiritual growth by effort alone; He invites us to abide, to stay connected to Him through prayer, His Word, and His people. Fruit is what happens on a healthy branch. Today, before you try to do more for God, spend a few quiet minutes simply being with Him.',
    prompt: 'Where have you been striving for fruit while neglecting the vine?',
  },
  {
    id: 'd2',
    t: 'New every morning',
    ref: 'Lamentations 3:22–23',
    body: 'Jeremiah wrote these words in a season of ruin, not comfort. His hope was not in his circumstances but in God’s character. Mercy that is new every morning means yesterday’s failures do not have the final word today.',
    prompt: 'What would it look like to receive today’s mercy instead of carrying yesterday’s regret?',
  },
];
export const FAQ = [
  [
    'Do I have to clean up my life before coming to Jesus?',
    'No. Jesus invites the weary and burdened to come to Him as they are (Matthew 11:28). Growth follows grace, not the other way around.',
  ],
  [
    'What if I still have doubts?',
    'Doubts are common, even among longtime believers. Bring them honestly to God and to trusted Christians. One father in the Gospels prayed, "Lord, I believe; help thou mine unbelief" (Mark 9:24).',
  ],
  [
    'Which Bible translation should I read?',
    'Choose a readable modern translation you will actually read. This preview shows the King James Version because it is in the public domain; licensed translations can be added later.',
  ],
  [
    'Do I need to go to church?',
    'Scripture encourages believers to gather regularly for worship and mutual encouragement (Hebrews 10:24–25). The Garden is meant to complement a local church, not replace it.',
  ],
];
export const TOPICS = [
  'Prayer',
  'Faith',
  'Grace',
  'Identity in Christ',
  'Forgiveness',
  'Anxiety and peace',
  'Serving others',
  'Holiness',
];
export const BOOKSTUDY = [
  'Genesis',
  'Psalms',
  'Proverbs',
  'Isaiah',
  'Matthew',
  'Mark',
  'John',
  'Acts',
  'Romans',
  'Ephesians',
  'Philippians',
  'James',
];
export const ENC = [
  'You are not behind. God is patient, and He finishes what He starts.',
  'Small, steady faithfulness grows deep roots.',
  'Someone in your life needs the encouragement you almost didn’t send. Send it.',
  'Rest is not wasted time when it is spent with Him.',
];
