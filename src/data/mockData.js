export const initialData = {
  user: { loggedIn: true, name: 'Aarav Sharma', email: 'aarav@student.in', branch: 'CSE • Sem 3' },
  enrolledIds: ['cse-sem3-2027', 'yakeen-2027-free'],
  accessKeys: [
    { code: 'ITACHI-ECE-2027', courseId: 'ece-sem4-2027', active: true },
    { code: 'ITACHI-EE-2027', courseId: 'ee-sem3-2027', active: true }
  ],
  liveClasses: [
    {
      id: 'live-1',
      title: 'Sequential Circuits — Flip Flops & Counters',
      subject: 'Digital Electronics',
      batch: 'CSE Sem 3 Master 2027',
      instructor: 'Er. Rahul Verma',
      status: 'LIVE',
      time: 'Live Now',
      viewers: 184,
      chat: [
        { user: 'Rohan', text: 'Sir JK flip flop race around condition repeat kar dijiye' },
        { user: 'Priya', text: 'Audio aur video clear hai!' }
      ]
    },
    {
      id: 'live-2',
      title: 'Molecular Basis of Inheritance — DNA Replication',
      subject: 'Botany',
      batch: 'Yakeen 2027',
      instructor: "Archana Ma'am",
      status: 'LIVE',
      time: 'Live Now',
      viewers: 412,
      chat: [{ user: 'Aman', text: 'Leading aur lagging strand clear ho gaya!' }]
    },
    {
      id: 'live-3',
      title: '8085 Microprocessor Addressing Modes',
      subject: '8085 Microprocessor',
      batch: 'ECE Sem 4 Target 2027',
      instructor: 'Prof. Ankit Mishra',
      status: 'UPCOMING',
      time: 'Today · 8:30 PM',
      viewers: 0,
      chat: []
    }
  ],
  tests: [
    {
      id: 'test-de-1',
      title: 'Digital Electronics — Logic Gates & K-Map',
      subject: 'Digital Electronics',
      durationMin: 5,
      questions: [
        { q: '4-variable Karnaugh Map (K-Map) mein total kitne cells hote hain?', options: ['8', '16', '32', '4'], answer: 1 },
        { q: 'Kaunse gates ko Universal Gates kaha jata hai?', options: ['AND & OR', 'XOR & XNOR', 'NAND & NOR', 'NOT & Buffer'], answer: 2 },
        { q: 'Binary number (1010)₂ ka decimal equivalent kya hoga?', options: ['8', '10', '12', '14'], answer: 1 },
        { q: "De Morgan's theorem ke according (A + B)' kiske barabar hota hai?", options: ["A' + B'", "A' · B'", 'A · B', "(A · B)'"], answer: 1 }
      ]
    },
    {
      id: 'test-dsa-1',
      title: 'Data Structures (C) — Linked List & Stack',
      subject: 'Data Structures',
      durationMin: 4,
      questions: [
        { q: 'Singly Linked List ke beginning mein node insert karne ki time complexity?', options: ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], answer: 0 },
        { q: 'Stack kaunsa principle follow karta hai?', options: ['FIFO', 'LIFO', 'Random Access', 'Priority'], answer: 1 },
        { q: 'Queue mein element delete karne ke operation ko kya kehte hain?', options: ['Push', 'Pop', 'Enqueue', 'Dequeue'], answer: 3 }
      ]
    }
  ],
  notesList: [
    {
      id: 'note-1',
      title: 'Digital Electronics — K-Map & Logic Gates Notes',
      subject: 'Digital Electronics',
      size: '4.2 MB',
      pages: 18,
      preview: [
        '1. Basic Logic Gates: AND, OR, NOT truth tables & symbols.',
        '2. Universal Gates: NAND & NOR se koi bhi circuit design karna.',
        '3. K-Map Rules: Gray code ordering (00, 01, 11, 10), Octet/Quad/Pair grouping.'
      ]
    },
    {
      id: 'note-2',
      title: 'Data Structures in C — Linked List & Trees PDF',
      subject: 'Data Structures',
      size: '3.6 MB',
      pages: 24,
      preview: [
        '1. struct Node { int data; struct Node *next; };',
        '2. Insertion at head, tail, and kth position with C code.',
        '3. Binary Tree traversals: Inorder, Preorder, Postorder.'
      ]
    }
  ],
  syllabusList: [
    {
      id: 'syl-1',
      title: 'Polytechnic CSE Semester 3 — Official Syllabus',
      branch: 'CSE • Sem 3',
      size: '1.2 MB',
      preview: [
        'Unit 1: Data Structures using C (Arrays, Linked List, Stack, Queue, Trees)',
        'Unit 2: Digital Electronics (Boolean Algebra, K-Map, Flip-Flops)',
        'Unit 3: Computer Organization & Architecture'
      ]
    },
    {
      id: 'syl-2',
      title: 'Polytechnic ECE Semester 4 — Official Syllabus',
      branch: 'ECE • Sem 4',
      size: '1.4 MB',
      preview: ['Unit 1: 8085 & 8086 Microprocessors', 'Unit 2: Signals & Systems', 'Unit 3: Analog Circuits']
    }
  ],
  notices: [
    { id: 'not-1', tag: 'EXAM', date: '29 Dec 2026', title: 'Semester 3 Practical & Viva Schedule Out', body: 'CSE aur Electrical Sem 3 ke practical exams 12 January 2027 se shuru honge.' },
    { id: 'not-2', tag: 'NEW', date: '27 Dec 2026', title: 'Sunday Mega MCQ Test — Digital Electronics & DSA', body: 'Is Sunday shaam 7:00 PM par Tests section mein live timed MCQ test khulega.' }
  ],
  courses: [
    {
      id: 'cse-sem3-2027',
      title: 'CSE Sem 3 Master 2027',
      badge: 'New',
      lang: 'Hinglish',
      audience: 'For Polytechnic CSE Sem 3',
      startsOn: '13 Apr 2026',
      endsOn: '01 Jul 2027',
      price: 499,
      originalPrice: 1499,
      isPaid: true,
      progress: 68,
      tagline: 'Live Classes, Notes & PYQs',
      todayClass: { subject: 'Digital Electronics', topic: 'Flip Flops Live Doubt Class', time: 'Today · 7:30 PM' },
      announcements: [{ date: '28 Dec 2026', text: 'Semester 3 Practical Viva PDF Notes upload ho gaye hain.' }],
      subjects: [
        {
          id: 'de-sub',
          name: 'Digital Electronics',
          icon: 'cpu',
          chapterCount: 14,
          chapters: [
            { id: 'de-mindmap', name: 'Mind Map || (Only PDF)', videos: 0, exercises: 0, pdfs: 6, lectures: [], notes: [{ title: 'Logic Gates & K-Map Mind Map.pdf', size: '1.8 MB' }], dpps: [] },
            {
              id: 'kmap-ch',
              name: 'Boolean Algebra & Karnaugh Map',
              videos: 9, exercises: 5, pdfs: 8,
              lectures: [
                {
                  id: 'lec-de-1',
                  title: 'Boolean Algebra & K-Map 08 : 4-Variable Simplification',
                  duration: '01:24:28',
                  date: '4 Nov 2026',
                  instructor: 'Er. Rahul Verma',
                  hlsUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                  notes: ['4-variable K-Map mein total 16 cells hote hain.', 'Grouping powers of 2 (16, 8, 4, 2, 1) mein hoti hai.']
                },
                {
                  id: 'lec-de-2',
                  title: 'Boolean Algebra & K-Map 07 : SOP & POS Forms',
                  duration: '01:12:15',
                  date: '2 Nov 2026',
                  instructor: 'Er. Rahul Verma',
                  hlsUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                  notes: ['SOP = Sum of Products.', 'POS = Product of Sums.']
                }
              ],
              notes: [{ title: 'Lecture 08 Class Notes — K-Map.pdf', size: '4.2 MB' }],
              dpps: [{ title: 'DPP 04 — K-Map Practice Sheet.pdf', size: '1.9 MB' }]
            }
          ]
        }
      ]
    },
    {
      id: 'yakeen-2027-free',
      title: 'Yakeen 2027',
      badge: 'New',
      lang: 'Hinglish',
      audience: 'For NEET & Class 12',
      startsOn: '15 Apr 2026',
      endsOn: '01 Jul 2027',
      price: 0,
      originalPrice: 3499,
      isPaid: false,
      progress: 45,
      tagline: 'Live Classes, DPPs & More',
      todayClass: { subject: 'Botany', topic: 'DNA Replication Live', time: 'Today · 6:00 PM' },
      announcements: [],
      subjects: [
        {
          id: 'botany-sub',
          name: 'Botany',
          icon: 'sprout',
          chapterCount: 25,
          chapters: [
            {
              id: 'flower-ch',
              name: 'Sexual Reproduction in Flowering Plant',
              videos: 9, exercises: 5, pdfs: 9,
              lectures: [
                {
                  id: 'lec-bot-1',
                  title: 'Flowering Plant 08 : Seed, Fruit & Apomixis',
                  duration: '01:24:28',
                  date: '4 Nov 2026',
                  instructor: "Archana Ma'am",
                  hlsUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                  notes: ['Apomixis bina fertilisation ke seed formation hai.']
                }
              ],
              notes: [{ title: 'Lec 08 Handwritten Slides.pdf', size: '5.4 MB' }],
              dpps: [{ title: 'DPP 05 — NCERT MCQs.pdf', size: '1.6 MB' }]
            }
          ]
        }
      ]
    },
    {
      id: 'ece-sem4-2027',
      title: 'ECE Sem 4 Target 2027',
      badge: 'New',
      lang: 'Hinglish',
      audience: 'For Polytechnic ECE Sem 4',
      startsOn: '26 Mar 2026',
      endsOn: '01 Jul 2027',
      price: 549,
      originalPrice: 1499,
      isPaid: true,
      progress: 0,
      tagline: 'Microprocessor, Signals & PYQs',
      todayClass: { subject: '8085 Microprocessor', topic: 'Addressing Modes', time: 'Today · 8:30 PM' },
      announcements: [],
      subjects: [
        {
          id: 'mp-sub',
          name: '8085 Microprocessor',
          icon: 'microchip',
          chapterCount: 11,
          chapters: [
            {
              id: 'mp-arch-ch',
              name: '8085 Architecture & Pin Diagram',
              videos: 8, exercises: 4, pdfs: 6,
              lectures: [
                {
                  id: 'lec-mp-1',
                  title: '8085 Microprocessor 01 : Pin Diagram',
                  duration: '01:10:20',
                  date: '7 Nov 2026',
                  instructor: 'Prof. Ankit Mishra',
                  hlsUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                  notes: ['8085 ek 8-bit microprocessor hai.']
                }
              ],
              notes: [{ title: '8085 Pin Diagram Notes.pdf', size: '2.9 MB' }],
              dpps: []
            }
          ]
        }
      ]
    }
  ]
};
