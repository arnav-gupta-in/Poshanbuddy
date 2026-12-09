// Realistic demo content. Edit freely; run `npm run seed` to reload.
// Local names use ISO codes: hi, kn, te, ta, mr, bn.

const L = (hi, kn, te, ta, mr, bn) => ({ hi, kn, te, ta, mr, bn });

export const CENTRES = [
  { centre_name: 'Anganwadi Centre 101 – Sunrise', location_area: 'Ward 7, Lucknow' },
  { centre_name: 'Anganwadi Centre 102 – Rainbow', location_area: 'Ward 3, Lucknow' },
];

export const BADGES = [
  { name: 'First Quiz Star', icon: '⭐', description: 'Finished your very first quiz!', criteria: { type: 'quiz_count', value: 1 } },
  { name: 'Quiz Champion', icon: '🏆', description: 'Finished 5 quizzes.', criteria: { type: 'quiz_count', value: 5 } },
  { name: 'Perfect Score', icon: '💯', description: 'Got every answer right in a quiz.', criteria: { type: 'perfect_quiz', value: 1 } },
  { name: 'Food Detective', icon: '🔍', description: 'Played the Food Recognition game.', criteria: { type: 'activity_count', activity: 'food_game', value: 1 } },
  { name: 'Plate Master', icon: '🍽️', description: 'Built your first healthy plate.', criteria: { type: 'activity_count', activity: 'plate', value: 1 } },
  { name: 'Story Explorer', icon: '📖', description: 'Finished an interactive story.', criteria: { type: 'activity_count', activity: 'story', value: 1 } },
  { name: 'Habit Starter', icon: '🌱', description: 'Ticked your first healthy habit.', criteria: { type: 'habit_count', value: 1 } },
  { name: 'Healthy Habit Hero', icon: '💪', description: 'Ticked 10 healthy habits.', criteria: { type: 'habit_count', value: 10 } },
  { name: 'Super Learner', icon: '🚀', description: 'Collected 100 learning points.', criteria: { type: 'points', value: 100 } },
  { name: 'Topic Master', icon: '🎓', description: 'Mastered 3 topics.', criteria: { type: 'topics_mastered', value: 3 } },
];

export const FOODS = [
  // plate_group, category, name, emoji, local names, fun note, in_game
  ['fruits', 'Fruit', 'Banana', '🍌', L('केला', 'ಬಾಳೆಹಣ್ಣು', 'అరటిపండు', 'வாழைப்பழம்', 'केळे', 'কলা'), 'Gives you energy to run and play!'],
  ['fruits', 'Fruit', 'Mango', '🥭', L('आम', 'ಮಾವಿನಹಣ್ಣು', 'మామిడిపండు', 'மாம்பழம்', 'आंबा', 'আম'), 'The king of fruits — sweet and full of colour.'],
  ['fruits', 'Fruit', 'Apple', '🍎', L('सेब', 'ಸೇಬು', 'ఆపిల్', 'ஆப்பிள்', 'सफरचंद', 'আপেল'), 'Crunchy and juicy!'],
  ['fruits', 'Fruit', 'Guava', '🍐', L('अमरूद', 'ಸೀಬೆಹಣ್ಣು', 'జామపండు', 'கொய்யா', 'पेरू', 'পেয়ারা'), 'A local favourite, great with a pinch of masala.'],
  ['fruits', 'Fruit', 'Orange', '🍊', L('संतरा', 'ಕಿತ್ತಳೆ', 'నారింజ', 'ஆரஞ்சு', 'संत्रे', 'কমলালেবু'), 'Juicy and full of sunshine colour.'],
  ['fruits', 'Fruit', 'Watermelon', '🍉', L('तरबूज', 'ಕಲ್ಲಂಗಡಿ', 'పుచ్చకాయ', 'தர்பூசணி', 'कलिंगड', 'তরমুজ'), 'Cool, juicy and perfect for summer.'],
  ['vegetables', 'Vegetable', 'Carrot', '🥕', L('गाजर', 'ಕ್ಯಾರೆಟ್', 'క్యారెట్', 'கேரட்', 'गाजर', 'গাজর'), 'Orange and crunchy!'],
  ['vegetables', 'Vegetable', 'Spinach (Palak)', '🥬', L('पालक', 'ಪಾಲಕ್', 'పాలకూర', 'பசலைக்கீரை', 'पालक', 'পালংশাক'), 'Green leafy veggies help you grow strong.'],
  ['vegetables', 'Vegetable', 'Tomato', '🍅', L('टमाटर', 'ಟೊಮೆಟೊ', 'టమాటా', 'தக்காளி', 'टोमॅटो', 'টমেটো'), 'Red, round and tasty in dal and sabzi.'],
  ['vegetables', 'Vegetable', 'Cucumber', '🥒', L('खीरा', 'ಸೌತೆಕಾಯಿ', 'దోసకాయ', 'வெள்ளரிக்காய்', 'काकडी', 'শসা'), 'Cool and watery — yummy in salad.'],
  ['vegetables', 'Vegetable', 'Potato', '🥔', L('आलू', 'ಆಲೂಗಡ್ಡೆ', 'బంగాళాదుంప', 'உருளைக்கிழங்கு', 'बटाटा', 'আলু'), 'Great mashed or in sabzi.'],
  ['vegetables', 'Vegetable', 'Brinjal', '🍆', L('बैंगन', 'ಬದನೆಕಾಯಿ', 'వంకాయ', 'கத்தரிக்காய்', 'वांगे', 'বেগুন'), 'Purple and soft when cooked.'],
  ['grains', 'Grain & Millet', 'Rice', '🍚', L('चावल', 'ಅನ್ನ', 'అన్నం', 'சாதம்', 'भात', 'ভাত'), 'Gives you energy for the whole day.'],
  ['grains', 'Grain & Millet', 'Roti (Chapati)', '🫓', L('रोटी', 'ಚಪಾತಿ', 'చపాతీ', 'சப்பாத்தி', 'चपाती', 'রুটি'), 'Soft and warm — eat it with dal and sabzi.'],
  ['grains', 'Grain & Millet', 'Ragi (Finger Millet)', '🌾', L('रागी', 'ರಾಗಿ', 'రాగి', 'கேழ்வரகு', 'नाचणी', 'রাগি'), 'A tiny grain with big strength!'],
  ['grains', 'Grain & Millet', 'Bajra (Pearl Millet)', '🌽', L('बाजरा', 'ಸಜ್ಜೆ', 'సజ్జలు', 'கம்பு', 'बाजरी', 'বাজরা'), 'Makes filling rotis, especially in winter.', false],
  ['protein', 'Protein', 'Dal (Lentils)', '🫘', L('दाल', 'ಬೇಳೆ', 'పప్పు', 'பருப்பு', 'डाळ', 'ডাল'), 'Helps your body grow and stay strong.'],
  ['protein', 'Protein', 'Egg', '🥚', L('अंडा', 'ಮೊಟ್ಟೆ', 'గుడ్డు', 'முட்டை', 'अंडे', 'ডিম'), 'A protein-packed breakfast helper.'],
  ['protein', 'Protein', 'Peanuts', '🥜', L('मूँगफली', 'ಕಡಲೆಕಾಯಿ', 'వేరుశనగ', 'வேர்க்கடலை', 'शेंगदाणे', 'চিনাবাদাম'), 'A crunchy snack that helps you grow.'],
  ['protein', 'Protein', 'Chana (Chickpeas)', '🫘', L('चना', 'ಕಡಲೆ', 'శనగలు', 'கொண்டைக்கடலை', 'हरभरा', 'ছোলা'), 'Roasted or boiled — a super snack.', false],
  ['dairy', 'Dairy', 'Milk', '🥛', L('दूध', 'ಹಾಲು', 'పాలు', 'பால்', 'दूध', 'দুধ'), 'Helps build strong bones and teeth.'],
  ['dairy', 'Dairy', 'Curd (Dahi)', '🥣', L('दही', 'ಮೊಸರು', 'పెరుగు', 'தயிர்', 'दही', 'দই'), 'Cool and creamy with rice or roti.'],
  ['dairy', 'Dairy', 'Paneer', '🧀', L('पनीर', 'ಪನೀರ್', 'పనీర్', 'பன்னீர்', 'पनीर', 'পনির'), 'Soft and yummy; made from milk.'],
  ['treats', 'Treat', 'Chips', '🍟', L('चिप्स', 'ಚಿಪ್ಸ್', 'చిప్స్', 'சிப்ஸ்', 'चिप्स', 'চিপস'), 'A crunchy treat — enjoy only sometimes.'],
  ['treats', 'Treat', 'Candy', '🍬', L('टॉफी', 'ಕ್ಯಾಂಡಿ', 'క్యాండీ', 'மிட்டாய்', 'टॉफी', 'লজেন্স'), 'Sweet treat — only sometimes!'],
  ['treats', 'Treat', 'Cold Drink', '🥤', L('कोल्ड ड्रिंक', 'ಕೋಲ್ಡ್ ಡ್ರಿಂಕ್', 'కూల్ డ్రింక్', 'குளிர்பானம்', 'कोल्ड ड्रिंक', 'কোল্ড ড্রিংক'), 'Water is the best drink — this is only an occasional treat.'],
  ['treats', 'Treat', 'Jalebi', '🍥', L('जलेबी', 'ಜಿಲೇಬಿ', 'జిలేబీ', 'ஜிலேபி', 'जिलबी', 'জিলাপি'), 'A festival sweet — enjoy on special days.', false],
];

const mcq = (emoji, question_text, options, correct_answer, explanation) => ({ emoji, question_text, options, correct_answer, explanation });

export const LESSONS = [
  {
    title: 'Rainbow Fruits & Veggies', topic: 'Fruits & Vegetables', age_group: '3-6', emoji: '🌈',
    body: 'Fruits and vegetables come in lots of colours! Orange carrots, green palak, red tomatoes and yellow bananas all help us grow big and strong. Try to eat many colours every day — that is called eating a rainbow! 🌈',
    questions: [
      mcq('🥭', 'Which one is a fruit?', ['Mango', 'Spinach', 'Rice'], 'Mango', 'Mango is a sweet, juicy fruit.'),
      mcq('🥕', 'Which vegetable is orange and crunchy?', ['Carrot', 'Cucumber', 'Palak'], 'Carrot', 'Carrots are orange and crunchy.'),
      mcq('🥬', 'Which one is a green leafy vegetable?', ['Palak (Spinach)', 'Banana', 'Roti'], 'Palak (Spinach)', 'Palak is a green leafy vegetable that helps us grow strong.'),
      mcq('🌈', 'How many colours should we try on our plate?', ['Many colours', 'Only white', 'Only brown'], 'Many colours', 'A colourful plate means lots of different foods!'),
    ],
  },
  {
    title: 'Super Grains & Millets', topic: 'Grains & Millets', age_group: '3-6', emoji: '🌾',
    body: 'Rice, roti, ragi and bajra are grains. They give us energy to run, jump and play! Millets like ragi and bajra are tiny grains grown in our own villages — and they are very filling.',
    questions: [
      mcq('🌾', 'Ragi is a…', ['Millet grain', 'Fruit', 'Sweet'], 'Millet grain', 'Ragi (finger millet) is a tiny, strong grain.'),
      mcq('🫓', 'Which is a healthy grain food?', ['Roti', 'Candy', 'Cold drink'], 'Roti', 'Roti is made from wheat or millet flour.'),
      mcq('🌽', 'Which one is a millet?', ['Bajra', 'Banana', 'Brinjal'], 'Bajra', 'Bajra (pearl millet) is a millet.'),
      mcq('⚡', 'Grains give our body…', ['Energy to play', 'Bright colours', 'Loud noise'], 'Energy to play', 'Grains are our energy foods.'),
    ],
  },
  {
    title: 'Dal, Eggs & Protein Power', topic: 'Protein Power', age_group: '3-6', emoji: '💪',
    body: 'Dal, eggs, chana and peanuts are full of protein. Protein helps our muscles and body grow strong. A katori of dal with roti or rice is a super meal!',
    questions: [
      mcq('🫘', 'Which one is a dal (pulse)?', ['Moong', 'Mango', 'Milk'], 'Moong', 'Moong is a pulse — a type of dal.'),
      mcq('🥚', 'Which one gives us protein?', ['Egg', 'Jelly', 'Lollipop'], 'Egg', 'Eggs are rich in protein.'),
      mcq('🥜', 'Peanuts and chana are…', ['Tasty protein snacks', 'Sweets', 'Drinks'], 'Tasty protein snacks', 'Roasted chana and peanuts make healthy snacks.'),
      mcq('💪', 'Protein helps our body…', ['Grow and stay strong', 'Turn blue', 'Fly'], 'Grow and stay strong', 'Protein helps muscles and bodies grow.'),
    ],
  },
  {
    title: 'Milk, Curd & Strong Bones', topic: 'Milk & Dairy', age_group: '3-6', emoji: '🥛',
    body: 'Milk, curd and paneer come from milk. They help build strong bones and teeth. Cows and buffaloes give us milk — say thank you to them! 🐄',
    questions: [
      mcq('🥛', 'Which one comes from milk?', ['Curd', 'Roti', 'Apple'], 'Curd', 'Curd (dahi) is made from milk.'),
      mcq('🦴', 'Milk foods help our bones and teeth…', ['Grow strong', 'Disappear', 'Shrink'], 'Grow strong', 'Milk foods help bones and teeth grow strong.'),
      mcq('🧀', 'Which one is a milk food?', ['Paneer', 'Potato', 'Cucumber'], 'Paneer', 'Paneer is made from milk.'),
      mcq('🐄', 'Where does milk come from?', ['Cow or buffalo', 'A tree', 'A rock'], 'Cow or buffalo', 'Cows and buffaloes give us milk.'),
    ],
  },
  {
    title: 'Clean Hands, Happy Tummy', topic: 'Healthy Habits', age_group: '3-6', emoji: '🧼',
    body: 'Before we eat, we wash our hands with soap and water — rub, rub, rub for as long as it takes to sing a song! Clean hands help keep germs away from our food.',
    questions: [
      mcq('🍽️', 'When should we wash our hands?', ['Before eating', 'Never', 'Only at night'], 'Before eating', 'Always wash hands before eating.'),
      mcq('🧼', 'How do we wash our hands properly?', ['Soap and water', 'Wipe on clothes', 'Just look at them'], 'Soap and water', 'Soap and water wash germs away.'),
      mcq('🪥', 'We brush our teeth…', ['Morning and night', 'Never', 'Only on Sunday'], 'Morning and night', 'Brushing twice a day keeps teeth happy.'),
      mcq('🍎', 'Which is a healthy habit?', ['Eat fruit daily', 'Skip all meals', 'Eat only sweets'], 'Eat fruit daily', 'A fruit a day is a great habit.'),
    ],
  },
  {
    title: 'Water is Wonderful', topic: 'Water & Drinks', age_group: '3-6', emoji: '💧',
    body: 'Water is the best drink! We should sip water through the day, especially after playing. Keep water clean and covered so it stays safe to drink.',
    questions: [
      mcq('💧', 'Best drink when we are thirsty?', ['Water', 'Cold drink', 'Syrup'], 'Water', 'Water is the best drink for thirst.'),
      mcq('🕐', 'We should drink water…', ['Through the day', 'Once a week', 'Never'], 'Through the day', 'Sip water through the day.'),
      mcq('🏃', 'Water helps us…', ['Stay fresh and active', 'Sleep forever', 'Turn green'], 'Stay fresh and active', 'Water keeps us fresh and active.'),
      mcq('🫗', 'Drinking water should be…', ['Clean and covered', 'Left open in dust', 'From a muddy pond'], 'Clean and covered', 'Keep water clean and covered.'),
    ],
  },
];

export const RECIPES = [
  { name: 'Ragi Porridge (Ragi Malt)', emoji: '🥣', language: 'en', prep_minutes: 15,
    ingredients: ['2 tbsp ragi flour', '1 cup water or milk', '1 tsp jaggery (optional)', 'A pinch of cardamom powder'],
    instructions: '1. Mix ragi flour with a little cold water to make a smooth paste.\n2. Boil the remaining water or milk and slowly stir in the paste.\n3. Cook on low heat for 5–7 minutes, stirring, until thick.\n4. Add jaggery and cardamom. Serve warm.' },
  { name: 'Vegetable Khichdi', emoji: '🍲', language: 'en', prep_minutes: 25,
    ingredients: ['1/2 cup rice', '1/4 cup moong dal', '1 carrot, chopped small', '1/4 cup peas', '1/4 tsp turmeric', 'Salt to taste', '1 tsp ghee'],
    instructions: '1. Wash rice and dal together.\n2. Add vegetables, turmeric, salt and 3 cups of water.\n3. Pressure cook for 3 whistles or simmer until soft.\n4. Mash lightly and top with ghee. Serve with curd.' },
  { name: 'Moong Dal Chilla', emoji: '🥞', language: 'en', prep_minutes: 20,
    ingredients: ['1 cup soaked moong dal', '1 small onion, finely chopped', 'A little grated carrot', 'Salt to taste', 'Oil for the pan'],
    instructions: '1. Grind soaked dal with a little water into a thick batter.\n2. Stir in vegetables and salt.\n3. Spread a ladle of batter on a hot pan.\n4. Cook both sides until golden. Serve with chutney.' },
  { name: 'Banana-Curd Bowl', emoji: '🍌', language: 'en', prep_minutes: 5,
    ingredients: ['1 ripe banana', '1/2 cup fresh curd', 'A few roasted peanuts, crushed (for children above 5)', 'A drizzle of honey or jaggery syrup (optional)'],
    instructions: '1. Slice the banana into small pieces.\n2. Add to a bowl of curd.\n3. Top with crushed peanuts. Enjoy cool!' },
  { name: 'Sprouts Chaat', emoji: '🥗', language: 'en', prep_minutes: 15,
    ingredients: ['1 cup steamed moong sprouts', '1 tomato, chopped', '1/2 cucumber, chopped', 'Lemon juice', 'Pinch of chaat masala'],
    instructions: '1. Steam the sprouts until soft.\n2. Mix with tomato and cucumber.\n3. Add lemon and a pinch of chaat masala. Serve fresh.' },
  { name: 'Palak Paratha', emoji: '🫓', language: 'en', prep_minutes: 30,
    ingredients: ['1 cup wheat flour', '1/2 cup boiled, pureed palak', 'Salt to taste', 'Little oil'],
    instructions: '1. Knead flour with palak puree and salt into a soft dough.\n2. Roll into rounds.\n3. Cook on a hot tawa with a little oil until golden spots appear.\n4. Serve with curd.' },
  { name: 'सब्जी खिचड़ी', emoji: '🍲', language: 'hi', prep_minutes: 25,
    ingredients: ['1/2 कप चावल', '1/4 कप मूँग दाल', '1 गाजर (छोटे टुकड़े)', '1/4 कप मटर', '1/4 चम्मच हल्दी', 'स्वादानुसार नमक', '1 चम्मच घी'],
    instructions: '1. चावल और दाल को धो लें।\n2. सब्जियाँ, हल्दी, नमक और 3 कप पानी डालें।\n3. कुकर में 3 सीटी आने तक पकाएँ।\n4. हल्का मसलकर ऊपर से घी डालें। दही के साथ परोसें।' },
  { name: 'रागी दलिया', emoji: '🥣', language: 'hi', prep_minutes: 15,
    ingredients: ['2 चम्मच रागी का आटा', '1 कप पानी या दूध', '1 चम्मच गुड़ (वैकल्पिक)', 'चुटकी भर इलायची पाउडर'],
    instructions: '1. रागी के आटे को थोड़े ठंडे पानी में घोल लें।\n2. बाकी पानी या दूध उबालकर घोल धीरे-धीरे मिलाएँ।\n3. धीमी आँच पर 5-7 मिनट चलाते हुए गाढ़ा होने तक पकाएँ।\n4. गुड़ और इलायची डालकर गरमागरम परोसें।' },
  { name: 'फल-दही कटोरी', emoji: '🍎', language: 'hi', prep_minutes: 5,
    ingredients: ['1 केला या सेब', '1/2 कप ताज़ा दही', 'थोड़ा सा गुड़ या शहद (वैकल्पिक)'],
    instructions: '1. फल को छोटे टुकड़ों में काट लें।\n2. दही में मिलाएँ।\n3. ठंडा-ठंडा परोसें।' },
];

export const STORIES = [
  {
    title: "Chhotu's Tiffin Adventure", emoji: '🎒', start_node: 'start',
    nodes: {
      start: { text: 'Chhotu opens his tiffin box at the Anganwadi. What should he eat first?', emoji: '🎒', choices: [
        { text: 'Crunchy carrot sticks 🥕', next: 'water', healthy: true, feedback: 'Great pick! Carrots are colourful and crunchy.' },
        { text: 'A big packet of chips 🍟', next: 'water', healthy: false, feedback: 'Chips are a treat — better to enjoy them only sometimes.' },
      ] },
      water: { text: 'After playing, Chhotu feels thirsty. What should he drink?', emoji: '🏃', choices: [
        { text: 'Cool clean water 💧', next: 'lunch', healthy: true, feedback: 'Yes! Water is the best drink.' },
        { text: 'A fizzy cold drink 🥤', next: 'lunch', healthy: false, feedback: 'Cold drinks are very sugary — water is best.' },
      ] },
      lunch: { text: 'Lunch time! The plate has roti, dal and sabzi. What does Chhotu say?', emoji: '🍛', choices: [
        { text: '"Yum, I will try every colour!" 🌈', next: 'end', healthy: true, feedback: 'Wonderful! Trying new foods helps us grow.' },
        { text: '"I only want sweets!" 🍬', next: 'end', healthy: false, feedback: 'Sweets are for special days. Dal and sabzi help us grow strong.' },
      ] },
      end: { ending: true, emoji: '🎉', text: 'What a day! Chhotu learned that healthy choices make us strong and happy.' },
    },
  },
  {
    title: 'Meera and the Magic Garden', emoji: '🌱', start_node: 'start',
    nodes: {
      start: { text: 'Meera finds a magic garden with a juicy tomato plant, green palak and a candy tree. What does she pick first?', emoji: '🌱', choices: [
        { text: 'Red tomatoes and green palak 🍅', next: 'wash', healthy: true, feedback: 'Super choice! Vegetables are full of colours.' },
        { text: 'Candies from the candy tree 🍭', next: 'wash', healthy: false, feedback: 'Candy is a treat for sometimes, not every time.' },
      ] },
      wash: { text: 'Before eating the vegetables, what should Meera do?', emoji: '🚰', choices: [
        { text: 'Wash them and her hands 🧼', next: 'share', healthy: true, feedback: 'Clean hands and clean food keep germs away!' },
        { text: 'Eat them right away', next: 'share', healthy: false, feedback: 'Always wash hands and vegetables first.' },
      ] },
      share: { text: "Meera's friend Arjun does not want to try palak. What should Meera do?", emoji: '🤝', choices: [
        { text: 'Share and say "Let us try it together!" 🤗', next: 'end', healthy: true, feedback: 'Lovely! Trying together makes it fun.' },
        { text: 'Tell Arjun that palak is yucky', next: 'end', healthy: false, feedback: 'Be kind and encourage friends to try new foods.' },
      ] },
      end: { ending: true, emoji: '🌟', text: 'Meera and Arjun had a wonderful, colourful snack in the magic garden!' },
    },
  },
];
