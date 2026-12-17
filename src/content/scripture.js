/* Scripture: King James Version (public domain). Texts checked against the KJV. */
export const KJV = 'KJV';
export const VERSES = [
  [
    'Lamentations 3:22–23',
    "It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.",
  ],
  [
    'Psalm 1:3',
    'And he shall be like a tree planted by the rivers of water, that bringeth forth his fruit in his season; his leaf also shall not wither; and whatsoever he doeth shall prosper.',
  ],
  [
    'John 15:5',
    'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.',
  ],
  [
    'Isaiah 40:31',
    'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
  ],
  [
    'Proverbs 3:5–6',
    'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.',
  ],
  ['Matthew 11:28', 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.'],
  ['Psalm 119:105', 'Thy word is a lamp unto my feet, and a light unto my path.'],
  [
    'Joshua 1:9',
    'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.',
  ],
  [
    'Romans 8:28',
    'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.',
  ],
  [
    '2 Corinthians 5:17',
    'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.',
  ],
  [
    'Psalm 46:10',
    'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.',
  ],
];
export const VTEXT = {
  'Philippians 4:6–7':
    'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God. And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.',
  'Matthew 16:24':
    'Then said Jesus unto his disciples, If any man will come after me, let him deny himself, and take up his cross, and follow me.',
  'John 9:25':
    'He answered and said, Whether he be a sinner or no, I know not: one thing I know, that, whereas I was blind, now I see.',
  'Ephesians 4:29':
    'Let no corrupt communication proceed out of your mouth, but that which is good to the use of edifying, that it may minister grace unto the hearers.',
  'Galatians 6:1':
    'Brethren, if a man be overtaken in a fault, ye which are spiritual, restore such an one in the spirit of meekness; considering thyself, lest thou also be tempted.',
};
VERSES.forEach(([r, t]) => (VTEXT[r] = t));
export const dayIdx = () => {
  const d = new Date();
  return Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5);
};
export const votd = () => {
  const [ref, t] = VERSES[dayIdx() % VERSES.length];
  return { ref, t };
};
export const BOOKS =
  'Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1Samuel 2Samuel 1Kings 2Kings 1Chronicles 2Chronicles Ezra Nehemiah Esther Job Psalm Psalms Proverbs Ecclesiastes Song_of_Solomon Song_of_Songs Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew Mark Luke John Acts Romans 1Corinthians 2Corinthians Galatians Ephesians Philippians Colossians 1Thessalonians 2Thessalonians 1Timothy 2Timothy Titus Philemon Hebrews James 1Peter 2Peter 1John 2John 3John Jude Revelation'
    .split(' ')
    .map((b) => b.replace(/_/g, ' ').replace(/^(\d)/, '$1 ').toLowerCase());
