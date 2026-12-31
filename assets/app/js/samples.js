// Sample businesses for the preview. Every name and number is invented. Text is always [English, Khmer].
// A finished back office does not have this file: make-backoffice.mjs writes js/config.js with the same names in it.
const BO = { preview: true, langs: ['en', 'km'], pages: null, api: '', currency: { code: 'USD', sign: '$', decimals: 2, after: false }, tax: 10, bill: 'INV-', info: null, choices: null };
const PEOPLE = [
    ['Sok Dara', 'សុខ ដារ៉ា'], ['Chan Sreyleak', 'ចាន់ ស្រីល័ក្ខ'], ['Kim Visal', 'គីម វិសាល'], ['Ly Bopha', 'លី បុប្ផា'],
    ['Heng Rithy', 'ហេង រិទ្ធី'], ['Keo Sophea', 'កែវ សុភា'], ['Nuon Pisey', 'នួន ពិសី'], ['Mao Vanna', 'ម៉ៅ វណ្ណា'],
    ['Pich Chenda', 'ពេជ្រ ចិន្ដា'], ['Ros Samnang', 'រស់ សំណាង'], ['Tep Kunthea', 'ទេព គន្ធា'], ['Yim Borey', 'យឹម បូរី'],
    ['Sam Malis', 'សំ ម៉ាលីស'], ['Oum Ratha', 'អ៊ុំ រដ្ឋា'], ['Chea Nimol', 'ជា និមល'], ['Long Sovann', 'ឡុង សុវណ្ណ'],
];
// Name, role and branch. The first one is the owner. A branch of null sees every branch.
const TEAM = [['Rath Mony', 'រ័ត្ន មុនី', 0, null], ['Meas Sokha', 'មាស សុខា', 1, 0], ['Prak Lina', 'ប្រាក់ លីណា', 2, 1], ['Nhem Tola', 'ញ៉ែម តុលា', 3, 0], ['Vong Sreymom', 'វង្ស ស្រីមុំ', 3, 2], ['Khiev Panha', 'ខៀវ បញ្ញា', 2, 2], ['Seng Davy', 'សេង ដាវី', 3, 1], ['Chhim Rotha', 'ឈឹម រដ្ឋា', 2, 0], ['Ouk Sreynich', 'អ៊ុក ស្រីនិច', 3, 2]];
const BRANCHES = [['Old Market', 'ផ្សារចាស់'], ['Lakeside', 'មាត់បឹង'], ['North Gate', 'ទ្វារខាងជើង']];
const JOBS = [['Count the cash drawer', 'រាប់លុយក្នុងថត'], ['Call the electrician', 'ហៅជាងភ្លើង'], ['Plan the holiday weekend', 'រៀបចំផែនការថ្ងៃឈប់សម្រាក'], ['Train the new colleague', 'បង្ហាត់បុគ្គលិកថ្មី'], ['Renew the business licence', 'បន្តអាជ្ញាប័ណ្ណអាជីវកម្ម']];
const NEWCOMERS = [['Chum Raksa', 'ជុំ រក្សា', 0, 35], ['Ngin Theary', 'ងិន ធារី', 1, 38], ['Pov Sambath', 'ពៅ សម្បត្តិ', 2, 40], ['Suon Leakena', 'សួន លក្ខិណា', 3, 42], ['Touch Vichet', 'ទូច វិចិត្រ', 0, 35], ['Var Sopheap', 'វ៉ា សុភាព', 1, 38]];

// Who may do what: one line per right (the order of RIGHTS in ui.js), one column per role. The owner may always do everything.
const CAN = [[1, 1, 1, 0], [1, 1, 1, 0], [1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0]];

// rows: name, category 0-3, amount, number, status
const TRADES = {
    restaurant: {
        trade: ['Restaurant', 'ភោជនីយដ្ឋាន'], name: ['Lotus Kitchen', 'ផ្ទះបាយឈូក'], icon: 'utensils',
        many: ['Menu', 'មុខម្ហូប'], one: ['dish', 'មុខម្ហូប'], code: 'D',
        cat: ['Category', 'ប្រភេទ'], cats: [['Mains', 'ម្ហូប', 'utensils'], ['Soups', 'ស៊ុប', 'soup'], ['Drinks', 'ភេសជ្ជៈ', 'cup'], ['Desserts', 'បង្អែម', 'cake']],
        amount: ['Price', 'តម្លៃ'], num: ['Sold this week', 'លក់បានសប្ដាហ៍នេះ'], unit: '',
        status: [['On sale', 'កំពុងលក់', 'ok'], ['Sold out', 'អស់', 'bad'], ['Hidden', 'លាក់', 'off']],
        watch: 1, watchText: [['dish is sold out', 'dishes are sold out'], 'មុខម្ហូប # មុខអស់'],
        income: ['Income', 'ចំណូល'], count: ['Orders', 'ការកុម្ម៉ង់'], avg: ['Average order', 'មធ្យមក្នុងមួយកុម្ម៉ង់'],
        base: 640, ticket: 11.5, share: [0.5, 0.17, 0.21, 0.12], week: [0.86, 0.84, 0.92, 0.96, 1.16, 1.34, 1.22],
        hist: ['Sold each month', 'លក់បានក្នុងមួយខែ'],
        roles: [['Owner', 'ម្ចាស់'], ['Manager', 'អ្នកគ្រប់គ្រង'], ['Cashier', 'អ្នកគិតលុយ'], ['Waiter', 'អ្នករត់តុ']],
        jobs: [['Order rice and fish sauce', 'កុម្ម៉ង់អង្ករ និងទឹកត្រី'], ['Print the new menu', 'បោះពុម្ពម៉ឺនុយថ្មី'], ['Clean the cold room', 'សម្អាតបន្ទប់ត្រជាក់'], ['Taste the new dessert', 'ភ្លក់បង្អែមថ្មី']],
        lines: [['Lunch for a group, per person', 'អាហារថ្ងៃត្រង់ ម្នាក់', 8.5], ['Party room, one evening', 'បន្ទប់ជប់លៀង មួយល្ងាច', 60], ['Drinks package', 'ឈុតភេសជ្ជៈ', 35], ['Delivery', 'ដឹកជញ្ជូន', 6]],
        more: [['Green papaya salad', 'ញាំល្ហុង', 0, 3.5], ['Beef skewers', 'សាច់គោចង្កាក់', 0, 4], ['Corn soup', 'ស៊ុបពោត', 1, 3.25], ['Passion fruit soda', 'សូដាផាសិន', 2, 2.5], ['Sticky rice cake', 'នំអន្សម', 3, 1.75], ['Steamed fish', 'ត្រីចំហុយ', 0, 9]],
        rows: [
            [['Fish amok', 'អាម៉ុកត្រី'], 0, 6.5, 84, 0], [['Beef lok lak', 'ឡុកឡាក់សាច់គោ'], 0, 7, 96, 0], [['Samlor korko', 'សម្លកកូរ'], 1, 5.5, 41, 0], [['Sour fish soup', 'សម្លម្ជូរត្រី'], 1, 6, 58, 0],
            [['Iced coffee', 'កាហ្វេទឹកកក'], 2, 2, 143, 0], [['Sugar cane juice', 'ទឹកអំពៅ'], 2, 1.5, 88, 1], [['Pumpkin custard', 'សង់ខ្យាល្ពៅ'], 3, 3, 29, 0], [['Banana in coconut', 'ចេកខ្ទិះ'], 3, 2.5, 33, 0],
            [['Grilled chicken', 'មាន់អាំង'], 0, 8, 62, 0], [['Fried rice', 'បាយឆា'], 0, 4.5, 107, 0], [['Lemongrass tea', 'តែស្លឹកគ្រៃ'], 2, 1.75, 47, 0], [['Prawn noodles', 'មីបង្គា'], 0, 6.75, 0, 1],
            [['Chicken porridge', 'បបរមាន់'], 1, 3.5, 52, 0], [['Mango sticky rice', 'បាយដំណើបស្វាយ'], 3, 3.5, 0, 2], [['Fresh coconut', 'ដូងក្រអូប'], 2, 2, 71, 0], [['Morning glory', 'ឆាត្រកួន'], 0, 3.5, 38, 0],
        ],
    },
    shop: {
        trade: ['Shop', 'ហាងលក់ទំនិញ'], name: ['Riverside Store', 'ហាងមាត់ទន្លេ'], icon: 'bag',
        many: ['Products', 'ទំនិញ'], one: ['product', 'ទំនិញ'], code: 'P',
        cat: ['Category', 'ប្រភេទ'], cats: [['Home', 'គ្រឿងក្នុងផ្ទះ', 'lamp'], ['Kitchen', 'ផ្ទះបាយ', 'pot'], ['Paper', 'សម្ភារៈសរសេរ', 'pencil'], ['Bags', 'កាបូប', 'bag']],
        amount: ['Price', 'តម្លៃ'], num: ['In stock', 'ក្នុងស្តុក'], unit: '',
        status: [['Selling', 'កំពុងលក់', 'ok'], ['Running low', 'ជិតអស់', 'warn'], ['Sold out', 'អស់', 'bad']],
        watch: 1, watchText: [['product is running low', 'products are running low'], 'ទំនិញ # មុខជិតអស់'],
        income: ['Sales', 'ការលក់'], count: ['Receipts', 'បង្កាន់ដៃ'], avg: ['Average receipt', 'មធ្យមក្នុងមួយបង្កាន់ដៃ'],
        base: 470, ticket: 14, share: [0.32, 0.28, 0.16, 0.24], week: [0.9, 0.88, 0.9, 1, 1.1, 1.3, 1.05],
        hist: ['Sold each month', 'លក់បានក្នុងមួយខែ'],
        roles: [['Owner', 'ម្ចាស់'], ['Manager', 'អ្នកគ្រប់គ្រង'], ['Cashier', 'អ្នកគិតលុយ'], ['Stock keeper', 'អ្នកកាន់ស្តុក']],
        jobs: [['Order more clay pots', 'កុម្ម៉ង់ឆ្នាំងដីបន្ថែម'], ['Change the shop window', 'រៀបចំបង្អួចហាងឡើងវិញ'], ['Count the lamps', 'រាប់ចង្កៀងក្នុងស្តុក'], ['Photograph the new bags', 'ថតរូបកាបូបថ្មី']],
        lines: [['Rattan lamp', 'ចង្កៀងផ្ដៅ', 24], ['Canvas bag, printed', 'កាបូបក្រណាត់ បោះពុម្ព', 12], ['Gift wrapping', 'ខ្ចប់កាដូ', 1.5], ['Delivery', 'ដឹកជញ្ជូន', 4]],
        more: [['Ceramic vase', 'ថូសេរ៉ាមិច', 0, 19], ['Table runner', 'កម្រាលតុ', 0, 11.5], ['Steel ladle', 'វែកដែក', 1, 4.25], ['Sticky notes', 'ក្រដាសស្អិត', 2, 1.2], ['Sling bag', 'កាបូបចំហៀង', 3, 16], ['Candle holder', 'ជើងទៀន', 0, 8.75]],
        rows: [
            [['Rattan lamp', 'ចង្កៀងផ្ដៅ'], 0, 24, 18, 0], [['Clay pot', 'ឆ្នាំងដី'], 1, 9.5, 4, 1], [['Notebook A5', 'សៀវភៅ A5'], 2, 1.8, 140, 0], [['Canvas bag', 'កាបូបក្រណាត់'], 3, 12, 36, 0],
            [['Silk cushion', 'ខ្នើយសូត្រ'], 0, 15, 3, 1], [['Bamboo tray', 'ថាសឫស្សី'], 1, 7.25, 52, 0], [['Pencil set', 'ឈុតខ្មៅដៃ'], 2, 3.4, 0, 2], [['Travel backpack', 'កាបូបស្ពាយ'], 3, 29, 11, 0],
            [['Woven mat', 'កន្ទេល'], 0, 18, 22, 0], [['Coffee filter', 'តម្រងកាហ្វេ'], 1, 4.75, 5, 1], [['Desk calendar', 'ប្រតិទិនតុ'], 2, 5, 64, 0], [['Coin purse', 'កាបូបកាក់'], 3, 3.9, 47, 0],
            [['Wall clock', 'នាឡិកាជញ្ជាំង'], 0, 21, 9, 0], [['Wooden spoon', 'ស្លាបព្រាឈើ'], 1, 2.2, 88, 0], [['Gel pen', 'ប៊ិច'], 2, 0.9, 210, 0], [['Laptop sleeve', 'ស្រោមកុំព្យូទ័រ'], 3, 14.5, 0, 2],
        ],
    },
    clinic: {
        trade: ['Clinic', 'គ្លីនិក'], name: ['Morning Clinic', 'គ្លីនិកអរុណ'], icon: 'pulse', people: true, few: true,
        many: ['Patients', 'អ្នកជំងឺ'], one: ['patient', 'អ្នកជំងឺ'], code: 'N',
        cat: ['Department', 'ផ្នែក'], cats: [['General', 'ទូទៅ', 'pulse'], ['Dental', 'ធ្មេញ', 'tooth'], ['Eyes', 'ភ្នែក', 'eye'], ['Children', 'កុមារ', 'baby']],
        amount: ['Balance due', 'ប្រាក់នៅសល់'], num: ['Visits', 'ចំនួនដងមក'], unit: '',
        status: [['Finished', 'ព្យាបាលចប់', 'ok'], ['In treatment', 'កំពុងព្យាបាល', 'warn'], ['Booked', 'បានណាត់', 'info']],
        watch: 1, watchText: [['patient is in treatment', 'patients are in treatment'], 'អ្នកជំងឺ # នាក់កំពុងព្យាបាល'],
        income: ['Payments', 'ការបង់ប្រាក់'], count: ['Visits', 'ការមកពិនិត្យ'], avg: ['Average visit', 'មធ្យមក្នុងមួយដង'],
        base: 410, ticket: 18, share: [0.38, 0.31, 0.13, 0.18], week: [1.2, 1.1, 1, 1.05, 1.1, 0.8, 0.25],
        hist: ['Visits each month', 'ចំនួនដងមកក្នុងមួយខែ'],
        roles: [['Owner', 'ម្ចាស់'], ['Doctor', 'វេជ្ជបណ្ឌិត'], ['Reception', 'អ្នកទទួលភ្ញៀវ'], ['Nurse', 'គិលានុបដ្ឋាក']],
        jobs: [['Order gloves and masks', 'កុម្ម៉ង់ស្រោមដៃ និងម៉ាស់'], ['Call tomorrow’s patients', 'ទូរស័ព្ទអ្នកជំងឺថ្ងៃស្អែក'], ['Check the dental chair', 'ពិនិត្យកៅអីធ្មេញ'], ['Refill the medicine cabinet', 'បំពេញទូថ្នាំ']],
        lines: [['General check-up', 'ពិនិត្យសុខភាពទូទៅ', 15], ['Teeth cleaning', 'សម្អាតធ្មេញ', 25], ['Eye test', 'ពិនិត្យភ្នែក', 12], ['Blood test', 'ពិនិត្យឈាម', 18]],
        more: NEWCOMERS,
        rows: PEOPLE.map((name, i) => [name, [0, 1, 3, 0, 2, 1, 0, 3, 1, 0, 2, 0, 3, 1, 0, 2][i], [0, 45, 0, 12, 0, 80, 0, 0, 25, 0, 30, 0, 0, 60, 0, 0][i], [3, 6, 2, 1, 4, 8, 1, 5, 3, 2, 2, 7, 1, 4, 9, 1][i], [0, 1, 2, 1, 0, 1, 2, 0, 1, 0, 2, 0, 2, 1, 0, 2][i]]),
    },
    school: {
        trade: ['School', 'សាលារៀន'], name: ['Palm Tree School', 'សាលាដើមត្នោត'], icon: 'cap', people: true,
        many: ['Students', 'សិស្ស'], one: ['student', 'សិស្ស'], code: 'S',
        cat: ['Class', 'ថ្នាក់'], cats: [['Grade 1', 'ថ្នាក់ទី 1', 'cap'], ['Grade 2', 'ថ្នាក់ទី 2', 'cap'], ['Grade 3', 'ថ្នាក់ទី 3', 'cap'], ['Grade 4', 'ថ្នាក់ទី 4', 'cap']],
        amount: ['Monthly fee', 'ថ្លៃសិក្សាប្រចាំខែ'], num: ['Attendance', 'វត្តមាន'], unit: '%',
        status: [['Paid', 'បានបង់', 'ok'], ['Due soon', 'ជិតដល់ថ្ងៃបង់', 'warn'], ['Late', 'បង់យឺត', 'bad']],
        watch: 2, watchText: [['student is late paying', 'students are late paying'], 'សិស្ស # នាក់បង់យឺត'],
        income: ['Fees collected', 'ថ្លៃសិក្សាទទួលបាន'], count: ['Payments', 'ការបង់ប្រាក់'], avg: ['Average payment', 'មធ្យមក្នុងមួយដង'],
        base: 520, ticket: 38, share: [0.29, 0.27, 0.23, 0.21], week: [1.3, 1.15, 1.05, 1, 0.95, 0.35, 0.05],
        hist: ['Attendance each month (%)', 'វត្តមានក្នុងមួយខែ (%)'],
        roles: [['Owner', 'ម្ចាស់'], ['Principal', 'នាយក'], ['Accountant', 'គណនេយ្យករ'], ['Teacher', 'គ្រូបង្រៀន']],
        jobs: [['Print the exam papers', 'បោះពុម្ពវិញ្ញាសា'], ['Call families who pay late', 'ទូរស័ព្ទគ្រួសារដែលបង់យឺត'], ['Book the sports field', 'កក់ទីលានកីឡា'], ['Prepare the report cards', 'រៀបចំព្រឹត្តិបត្រពិន្ទុ']],
        lines: [['Monthly fee', 'ថ្លៃសិក្សាមួយខែ', 38], ['School uniform', 'ឯកសណ្ឋាន', 14], ['Books, one set', 'សៀវភៅមួយឈុត', 22], ['School bus, one month', 'រថយន្តសាលា មួយខែ', 16]],
        more: NEWCOMERS,
        rows: PEOPLE.map((name, i) => [name, i % 4, [35, 38, 40, 42][i % 4], [98, 91, 87, 95, 100, 78, 93, 96, 89, 99, 72, 94, 97, 85, 92, 100][i], [0, 0, 2, 0, 1, 2, 0, 0, 1, 0, 2, 0, 0, 0, 1, 0][i]]),
    },
    service: {
        trade: ['Service', 'សេវាកម្ម'], name: ['Bright Home Service', 'សេវាផ្ទះស្អាត'], icon: 'phone', people: true, few: true,
        many: ['Customers', 'អតិថិជន'], one: ['customer', 'អតិថិជន'], code: 'C',
        cat: ['Service', 'សេវាកម្ម'], cats: [['Cleaning', 'សម្អាត', 'home'], ['Repair', 'ជួសជុល', 'settings'], ['Moving', 'ដឹកជញ្ជូន', 'cart'], ['Garden', 'សួនច្បារ', 'sun']],
        amount: ['Balance due', 'ប្រាក់នៅសល់'], num: ['Jobs done', 'ចំនួនការងារ'], unit: '',
        status: [['Finished', 'រួចរាល់', 'ok'], ['In progress', 'កំពុងធ្វើ', 'warn'], ['Booked', 'បានណាត់', 'info']],
        watch: 1, watchText: [['job is in progress', 'jobs are in progress'], 'ការងារ # កំពុងធ្វើ'],
        income: ['Payments', 'ការបង់ប្រាក់'], count: ['Jobs', 'ការងារ'], avg: ['Average job', 'មធ្យមក្នុងមួយការងារ'],
        base: 390, ticket: 32, share: [0.42, 0.27, 0.19, 0.12], week: [1.05, 1, 1.02, 1.04, 1.12, 1.3, 0.55],
        hist: ['Jobs each month', 'ការងារក្នុងមួយខែ'],
        roles: [['Owner', 'ម្ចាស់'], ['Manager', 'អ្នកគ្រប់គ្រង'], ['Office', 'ការិយាល័យ'], ['Field worker', 'បុគ្គលិកចុះធ្វើការ']],
        jobs: [['Buy cleaning supplies', 'ទិញសម្ភារៈសម្អាត'], ['Service the van', 'ថែទាំរថយន្ត'], ['Call customers for tomorrow', 'ទូរស័ព្ទអតិថិជនសម្រាប់ថ្ងៃស្អែក'], ['Order new uniforms', 'កុម្ម៉ង់ឯកសណ្ឋានថ្មី']],
        lines: [['Home cleaning, per hour', 'សម្អាតផ្ទះ ក្នុងមួយម៉ោង', 8], ['Repair visit', 'ចុះជួសជុលម្ដង', 20], ['Moving, small van', 'ដឹកជញ្ជូន រថយន្តតូច', 45], ['Garden care', 'ថែសួន', 25]],
        more: NEWCOMERS,
        rows: PEOPLE.map((name, i) => [name, [0, 1, 0, 2, 3, 0, 1, 0, 2, 0, 3, 1, 0, 0, 2, 1][i], [0, 20, 0, 45, 0, 64, 0, 0, 0, 25, 0, 40, 0, 16, 0, 0][i], [4, 2, 7, 1, 5, 9, 2, 3, 1, 6, 4, 2, 8, 3, 1, 5][i], [0, 1, 2, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 2, 0][i]]),
    },
};
