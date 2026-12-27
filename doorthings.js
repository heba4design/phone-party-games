// What people bring to the door, and the secret rules of the doorman. Used by the TV and the phones; the pictures are in doorthings.webp in the same order.
// id | t(oy box), f(ood) or s(tar) | name | colour (r y g b w n(brown) o k p v, - = no clear one) | what is true of it, "x?" = nobody can say for sure | how it is built
// E eaten or drunk, K at home in the kitchen, W wheels, F in the sky, A at the sea, B round like a ball, X breaks easily, L alive, H bigger than you, T needs electricity, C worn, G gives light, N makes a sound, O sat or slept on
const T = `
dallah|t|دلة|y|K X?|c:f4b52e
fanoos|t|فانوس|r|G X? T?|c:e8413c on:1
clock|t|ساعة|y|N T? X? B?|c:ffc83d
books|t|كتب|-||c:2b7fe0
lamp|t|أباجورة|y|G T X?|c:ffc83d on:1
chair|t|كرسي|b|O|c:2b7fe0
sofa|t|كنبة|r|O H?|c:e8413c c2:ffc83d
tv|t|تلفزيون|o|T N G?|c:ff7a2d
radio|t|راديو|r|T N|c:e8413c
gift|t|هدية|r||c:e8413c c2:ffc83d
balloons|t|بالونات|-|F B? X? N?|c:e8413c n:4
hat|t|قبعة|b|C|c:2b7fe0
shoe|t|جزمة|r|C|c:e8413c
umb|t|مظلة|y||c:ffc83d
fridge|t|ثلاجة|b|T K H N? G?|c:2b7fe0 n:2
kettle|t|إبريق|g|K N? T?|c:52b648
mug|t|كوب|y|K X|c:ffc83d
cake|t|كيكة|p|E|c:ff70b0 n:2
donut|t|دونات|p|E B?|c:ff70b0
cone|t|آيس كريم|-|E|c:ff70b0 n:2
lolly|t|مصاصة|r|E B?|c:e8413c
teddy|t|دبدوب|n||c:b87a3e c2:e8413c
train|t|قطار|-|W N H T? G?|c:2b7fe0 n:1
rocket|t|صاروخ|-|F H N T? G?|c:e8413c n:1
robot|t|روبوت|b|T N G?|c:2b7fe0 n:1
football|t|كورة|-|B|c:37333f
drum|t|طبلة|r|N|c:e8413c c2:ffc83d
bed|t|سرير|b|O H?|c:2b7fe0 c2:2b7fe0
kite|t|طيارة ورقية|y|F|c:ffc83d c2:ff7a2d n:3
house|t|بيت|r|H G? T?|c:e8413c c2:e8413c n:2
starfish|t|نجمة بحر|o|A L|c:ff7a2d
shell|t|صدفة|p|A X?|c:ff70b0
sail|t|قارب|b|A H|c:2b7fe0 c2:2b7fe0 n:1
palm|t|نخلة|g|L H|n:2 c:ffc83d
crab|t|سلطعون|r|A L E?|c:e8413c
gull|t|نورس|w|F L N A|c:fff8ea
cloud|t|غيمة|w|F H|n:3
sun|t|شمس|y|F G B H|c:ffc83d
sandal|t|صندل|g|C A?|c:52b648
fish|t|سمكة|r|A L E?|c:e8413c c2:ffc83d n:2
anchor|t|مرساة|r|A H?|c:e8413c
sub|t|غواصة|y|A H N? T?|c:ffc83d n:2
turtle|t|سلحفاة|g|L A?|c:52b648 c2:7bc043
basket|t|سلة|n||c:b87a3e
cat|t|قطوة|o|L N|c:ff7a2d c2:2b7fe0
windmill|t|طاحونة|-|H N?|c:e8413c n:4
tractor|t|تراكتور|g|W N H T? G?|c:52b648
tree|t|شجرة|g|L H|c:52b648 n:0
sheep|t|خروف|w|L N|c:fff8ea
hen|t|دجاجة|w|L N E?|c:fff8ea n:0
duck|t|بطة|y|L N A?|c:ffc83d
pumpkin|t|قرع|o|E B|c:ff7a2d n:1
mush|t|فطر|r|E? L?|c:e8413c n:2
butterfly|t|فراشة|b|F L|c:2b7fe0 c2:74d2f7
tent|t|خيمة|-|H O?|c:e8413c c2:ffc83d
camel|t|جمل|n|L H N?|c:b87a3e c2:e8413c
cactus|t|صبّارة|g|L H?|n:1 c:52b648
moon|t|قمر|-|F G B H|c:ffd98a k:0
stars|s|نجمة|y|F G H|
thermos|t|ترمس|r|K|c:e8413c
backpack|t|شنطة|b|C?|c:2b7fe0 c2:74d2f7
planet|t|كوكب|o|F B H|c:ff7a2d c2:ffc83d k:1
car|t|سيارة|r|W N H T? G?|c:e8413c
bus|t|باص|y|W N H T? G?|c:ffc83d n:3
bike|t|سيكل|b|W N?|c:2b7fe0
signal|t|إشارة مرور|-|T G H|k:0
skate|t|سكيت بورد|g|W|c:52b648
barrel|t|برميل|b||c:2b7fe0
fan|t|مروحة|b|T N|c:2b7fe0 n:4
toolbox|t|صندوق عدة|r||c:e8413c
ladder|t|سلّم|y|H|n:5 c:ffc83d
swing|t|مرجيحة|g|O H? N?|c:52b648 n:1
snowman|t|رجل ثلج|w|H?|c:e8413c c2:e8413c n:3
alarm|t|منبّه|r|N G? T? B?|c:e8413c
ruler|t|مسطرة|y||c:ffc83d n:8
cap|t|كاب|b|C|c:2b7fe0 c2:fff8ea
cushion|t|مخدة|p|O|c:ff70b0 c2:fff8ea
vase|t|مزهرية|b|X|c:2b7fe0 fc:ff70b0 n:3
toaster|t|محمصة|r|K T N?|c:e8413c n:2
octopus|t|أخطبوط|v|A L E?|c:9254de n:6
lighthouse|t|منارة|-|G H A T? N?|c:e8413c n:3
jeep|t|جيب|g|W N H T? G?|c:52b648 n:1
slide|t|زحليقة|y|H|c:ffc83d c2:ffc83d
lifebuoy|t|طوق نجاة|o|A B?|c:ff7a2d
apple|f|تفاحة|r|E B|
banana|f|موز|y|E|
avocado|f|أفوكادو|g|E|
carrot|f|جزر|o|E|
egg|f|بيض|w|E X B?|
lemon|f|ليمون|y|E B?|
orange|f|برتقال|o|E B|
tomato|f|طماط|r|E B|
grapes|f|عنب|v|E B?|
strawberry|f|فراولة|r|E|
cheese|f|جبن|y|E|
milk|f|حليب|w|E|
eggplant|f|باذنجان|v|E|
coconut|f|جوز هند|n|E B X?|
chocolate|f|شوكولاتة|n|E|
pan|f|مقلاة|k|K|
cucumber|f|خيار|g|E|
lettuce|f|خس|g|E|
potato|f|بطاطس|n|E B?|
bread|f|خبز|n|E|
pot|t|قدر|r|K|c:e8413c
stove|t|فرن|-|K T? H?|
board|t|لوح تقطيع|n|K|
jar|t|برطمان|r|K X|
mower|t|قصّاصة عشب|g|W N T?|c:52b648
rover|t|عربة فضاء|-|W T? F? H?|
cart|t|عربة فشار|-|W|
globe|t|كرة أرضية|-|B|c:2b7fe0
beachball|t|كورة بحر|-|B A?|c:e8413c c2:ffc83d
cupcake|t|كب كيك|p|E|c:ff70b0
pencils|t|أقلام|-||n:4
telescope|t|تلسكوب|b||c:2b7fe0
bucket|t|سطل|r|A?|c:e8413c k:0
castle|t|قلعة رمل|y|A?|c:e8413c n:2
parasol|t|شمسية|r|A? H?|c:e8413c c2:fff8ea
bench|t|كنبة حديقة|n|O H?|c:cf9150
`;
export const ITEMS = T.trim().split("\n").map((l, n) => { const [id, src, name, c, at, how] = l.split("|"), q = {}, P = {}; for (const w of at.split(" ")) if (w) q[w[0]] = w[1] === "?" ? null : true; for (const w of (how || "").split(" ")) if (w) { const [k, v] = w.split(":"); P[k] = /^c2?$|^fc$/.test(k) ? parseInt(v, 16) : +v; } if (q.E) { if (q.K === undefined) q.K = null; if (q.L === undefined) q.L = null; } return { n, id, src, name, c, q, P }; });
export const COLS = 12, ROWS = Math.ceil(ITEMS.length / COLS);
const bare = s => s.replace(/[\u064b-\u0652]/g, ""), is = k => i => i.q[k] === undefined ? false : i.q[k], col = (...L) => i => i.c === "-" ? null : L.includes(i.c), not = f => i => { const v = f(i); return v === null ? null : !v; }, has = a => i => bare(i.name).includes(a);
// id, level (1 easy … 3 hard), the rule, a hint, the test
export const RULES = [
  ["red", 1, "بس الأشياء الحمرا", "شوفوا اللون", col("r")], ["yellow", 1, "بس الأشياء الصفرا", "شوفوا اللون", col("y")], ["blue", 1, "بس الأشياء الزرقا", "شوفوا اللون", col("b")], ["green", 1, "بس الأشياء الخضرا", "شوفوا اللون", col("g")], ["food", 1, "بس اللي ينوكل أو ينشرب", "فكروا وش تسوون فيه", is("E")], ["wheels", 1, "بس اللي له كفرات", "شوفوا من تحت", is("W")], ["sky", 1, "بس اللي نشوفه فوق بالسما", "فكروا وين نشوفه", is("F")], ["sea", 1, "بس اللي مكانه بالبحر", "فكروا وين مكانه", is("A")], ["alive", 1, "بس الكائنات الحية", "فكروا: وش يفرق عن غيره؟", is("L")], ["huge", 1, "بس اللي أكبر منكم بالحقيقة", "فكروا بحجمه الحقيقي", is("H")],
  ["round", 2, "بس المدوّر مثل الكورة", "شوفوا الشكل", is("B")], ["power", 2, "بس اللي يشتغل بالكهرب", "فكروا كيف يشتغل", is("T")], ["light", 2, "بس اللي ينوّر", "فكروا فيه بالليل", is("G")], ["sound", 2, "بس اللي يطلع صوت", "استخدموا أذانكم", is("N")], ["kitchen", 2, "بس أغراض المطبخ", "فكروا وين مكانه", is("K")], ["warm", 2, "بس الأحمر والبرتقالي", "شوفوا اللون", col("r", "o")], ["cold", 2, "بس الأزرق والأخضر", "شوفوا اللون", col("b", "g")], ["nofood", 2, "كل شي، إلا اللي ينوكل", "فكروا وش اللي ما يدخل", not(is("E"))], ["noalive", 2, "كل شي، إلا الكائنات الحية", "فكروا وش اللي ما يدخل", not(is("L"))], ["small", 2, "بس اللي أصغر منكم بالحقيقة", "فكروا بحجمه الحقيقي", not(is("H"))],
  ["ra", 3, "بس اللي اسمه فيه حرف «ر»", "شوفوا الاسم", has("ر")], ["ba", 3, "بس اللي اسمه فيه حرف «ب»", "شوفوا الاسم", has("ب")], ["la", 3, "بس اللي اسمه فيه حرف «ل»", "شوفوا الاسم", has("ل")], ["sa", 3, "بس اللي اسمه فيه حرف «س»", "شوفوا الاسم", has("س")], ["ta", 3, "بس اللي اسمه آخره «ة»", "شوفوا الاسم", i => bare(i.name).endsWith("ة")], ["ma", 3, "بس اللي اسمه أوله «م»", "شوفوا الاسم", i => i.name[0] === "م"], ["short", 3, "بس اللي اسمه 4 حروف أو أقل", "شوفوا الاسم", i => bare(i.name).length <= 4], ["two", 3, "بس اللي اسمه كلمتين", "شوفوا الاسم", i => i.name.includes(" ")],
].map(([id, lv, text, hint, ok]) => ({ id, lv, text, hint, ok }));
export const NAME = Object.fromEntries(ITEMS.map(i => [i.id, i]));
// the picture of a thing as CSS (a background out of the sheet)
export const cell = n => "background-size:" + COLS * 100 + "% " + ROWS * 100 + "%;background-position:" + (n % COLS) / (COLS - 1) * 100 + "% " + (ROWS > 1 ? Math.floor(n / COLS) / (ROWS - 1) * 100 : 0) + "%";
