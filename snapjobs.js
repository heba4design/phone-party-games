// صوّرها أول!: what to look for. Every thing is found in any home, and the two small models know it (d: detector words, c: classifier words)
const T = (k, n, g, i, r, d, c, q, easy) => ({ k, n, f: g === "f", i, r, d: d ? d.split(",") : [], c: c ? c.split(",") : [], q, easy: !!easy });
export const ROOMS = ["المطبخ", "الصالة", "غرفة النوم", "الحمام", ""];
export const THINGS = [
  T("cup", "كوب", "m", "☕", 0, "cup,wine glass", "coffee mug,cup,espresso,goblet,beer glass,measuring cup", "نملّيه ونفضّيه كل يوم، ولا يشتكي", 1),
  T("spoon", "ملعقة", "f", "🥄", 0, "spoon", "wooden spoon,ladle,spatula", "تروح للفم شبعانة، وترجع جوعانة", 1),
  T("plate", "صحن", "m", "🍽️", 0, "bowl", "plate,soup bowl,mixing bowl,Petri dish", "يشيل الأكل كله، ولا يذوق منه شي", 1),
  T("pot", "قدر أو مقلاة", "m", "🍳", 0, "", "frying pan,wok,caldron,Crock Pot,Dutch oven,strainer,stove,milk can,mixing bowl,waffle iron", "يجلس على النار، ولا يقول آخ"),
  T("tea", "براد شاي أو دلة", "m", "🫖", 0, "", "teapot,coffeepot,pitcher,water jug,whiskey jug,espresso maker", "بطنه حار، ويصب للضيوف"),
  T("water", "قارورة موية", "f", "💧", 0, "bottle", "water bottle,pop bottle,water jug,beer bottle", "نشرب منها، وغطاها يضيع دايم", 1),
  T("fridge", "ثلاجة", "f", "🧊", 0, "refrigerator", "refrigerator,vending machine", "باردة من جوّا، والكل يزورها آخر الليل"),
  T("oven", "فرن أو ميكرويف", "m", "🔥", 0, "microwave,oven", "microwave,stove,toaster,rotisserie", "نحط الأكل بارد، ويطلّعه حار"),
  T("fruit", "فاكهة", "f", "🍌", 0, "banana,apple,orange", "banana,orange,lemon,Granny Smith,strawberry,pineapple,pomegranate,fig,custard apple,jackfruit", "من الشجرة للثلاجة، وما تحتاج طبخ"),
  T("veg", "خضرة", "f", "🥒", 0, "carrot,broccoli", "cucumber,zucchini,bell pepper,cauliflower,head cabbage,artichoke,mushroom,broccoli,acorn squash,butternut squash,spaghetti squash,cardoon", "تجي من المزرعة، وتصير سلطة"),
  T("sack", "كيس بلاستيك", "m", "🛍️", 0, "", "plastic bag,packet,mailbag", "يجي من البقالة مليان، ويقعد بالبيت فاضي"),
  T("bin", "سلة زبالة", "f", "🗑️", 0, "", "ashcan,bucket,barrel,crate", "تاكل كل شي ما نبيه"),
  T("broom", "مكنسة", "f", "🧹", 0, "", "broom,vacuum,swab,plunger", "ترقص بالبيت كله، وتاكل الغبار"),
  T("remote", "ريموت", "m", "🎛️", 1, "remote", "remote control", "صغير، ويتحكم بأكبر شاشة", 1),
  T("tv", "تلفزيون أو شاشة", "m", "📺", 1, "tv,laptop", "television,monitor,screen,home theater,desktop computer,entertainment center,laptop,notebook", "كلنا نطالعه، وما يطالع أحد"),
  T("sofa", "كنبة", "f", "🛋️", 1, "couch", "studio couch,rocking chair", "لها يدين وما تصفق"),
  T("chair", "كرسي", "m", "🪑", 1, "chair,bench", "folding chair,rocking chair,barber chair,throne", "له أربع رجول وما يمشي", 1),
  T("book", "كتاب", "m", "📕", 1, "book", "book jacket,comic book,binder,menu,crossword puzzle,envelope,web site,packet", "كله أوراق، وما هو شجرة", 1),
  T("clock", "ساعة", "f", "⏰", 1, "clock", "analog clock,wall clock,digital clock,digital watch,stopwatch", "عندها عقارب وما تلدغ", 1),
  T("plant", "زرعة", "f", "🪴", 1, "potted plant,vase", "pot,vase,greenhouse", "تشرب موية، ولا تقول شكرًا"),
  T("rug", "سجادة أو دعّاسة", "f", "🧶", 1, "", "doormat,prayer rug", "ممدودة بالأرض طول اليوم، وما تتعب"),
  T("speaker", "سماعة", "f", "🔊", 1, "", "loudspeaker,radio,cassette player,CD player,tape player,iPod", "ما لها فم، وصوتها يعبّي الغرفة"),
  T("pillow", "مخدة", "f", "💤", 2, "", "pillow,quilt,studio couch", "تشيل راسكم طول الليل", 1),
  T("bed", "سرير", "m", "🛏️", 2, "bed", "four-poster,quilt,studio couch,crib,sleeping bag", "نحبه بالليل، ونحبه أكثر الصبح"),
  T("lamp", "لمبة أو أباجورة", "f", "💡", 2, "", "table lamp,lampshade,spotlight,torch,candle", "شمس صغيرة، تنطفي بزر"),
  T("curtain", "ستارة", "f", "🪟", 2, "", "shower curtain,window shade,theater curtain,window screen", "تنفتح للشمس، وتتسكّر بالليل"),
  T("sock", "شراب", "m", "🧦", 2, "", "sock,Christmas stocking", "دايم زوج، ودايم واحد منهم يضيع"),
  T("shirt", "تيشيرت أو بلوزة", "m", "👕", 2, "", "jersey,sweatshirt,cardigan,pajama", "له يدين طويلة أو قصيرة، وما له راس"),
  T("bag", "شنطة", "f", "🎒", 2, "backpack,handbag,suitcase", "backpack,purse,mailbag,wallet", "بطنها مليان، ونشيلها على ظهورنا", 1),
  T("glasses", "نظارة", "f", "🕶️", 2, "", "sunglasses,sunglass,loupe", "ما تشوف، وتخلينا نشوف"),
  T("perfume", "عطر", "m", "🌸", 2, "", "perfume,lotion,hair spray", "نرشّه وما نشوفه، والكل يعرف إنه موجود"),
  T("closet", "دولاب", "m", "🚪", 2, "", "wardrobe,china cabinet,medicine chest,chiffonier,file,bookcase", "بيت الملابس، وبابه يصرصر"),
  T("shoe", "جزمة أو نعال", "f", "👟", 4, "", "running shoe,Loafer,clog,cowboy boot,sandal", "ما تطلع من البيت إلا ومعها أختها", 1),
  T("switch", "مفتاح النور", "m", "🔘", 4, "", "switch", "على الجدار، وبضغطة يغيّر الغرفة كلها"),
  T("pen", "قلم", "m", "🖊️", 4, "", "ballpoint,fountain pen,quill,rubber eraser,pencil box", "يكتب كل شي، وما يعرف يقرا", 1),
  T("box", "كرتون", "m", "📦", 4, "", "carton,crate,packet,envelope", "يوصل مليان، ومحد يعرف وش يسوي فيه بعدين"),
  T("ball", "كورة", "f", "⚽", 4, "sports ball", "soccer ball,volleyball,basketball,tennis ball,rugby ball,ping-pong ball,golf ball,croquet ball", "الكل يركض وراها، وهي ما تهرب"),
  T("pc", "لابتوب أو كيبورد", "m", "💻", 4, "laptop,keyboard,mouse", "laptop,notebook,computer keyboard,typewriter keyboard,mouse,space bar", "كله أزرار وحروف"),
  T("tissue", "مناديل", "f", "🧻", 3, "", "toilet tissue,paper towel", "تمسح دموعنا وتروح", 1),
  T("soap", "صابون أو شامبو", "m", "🧼", 3, "", "soap dispenser,lotion,sunscreen,hair spray,pill bottle", "كل ما ساعدنا يصغر"),
  T("brush", "فرشة أسنان", "f", "🪥", 3, "toothbrush", "paintbrush,swab", "تنظّف الأسنان، وما عندها ولا سن"),
  T("towel", "منشفة", "f", "🧺", 3, "", "bath towel,velvet,quilt", "كل ما نشّفت غيرها تبللت", 1),
  T("sink", "مغسلة", "f", "🚰", 3, "sink", "washbasin,tub,bathtub", "تشرب طول اليوم، وما ترتوي"),
  T("washer", "غسالة", "f", "🌀", 3, "", "washer,dishwasher", "تلف وتلف، وتطلع الملابس نظيفة"),
  T("iron", "مكواة", "f", "♨️", 3, "", "iron", "حارّة، وتكره التجاعيد"),
  T("bucket", "سطل", "m", "🪣", 3, "", "bucket,ashcan,measuring cup", "ينشال مليان، ويرجع فاضي"),
  T("dryer", "استشوار", "m", "💨", 3, "hair drier", "hand blower", "هواه حار، وصوته أعلى منه"),
];
// hue from…to in degrees (from > to goes over zero), least colour and light
export const COLORS = [
  { k: "red", n: "أحمر", c: "#f0342c", h: [342, 13], s: .45, v: .2 }, { k: "yellow", n: "أصفر", c: "#ffcb1f", h: [40, 68], s: .42, v: .38 }, { k: "green", n: "أخضر", c: "#3dc25a", h: [72, 170], s: .24, v: .14 },
  { k: "blue", n: "أزرق", c: "#2f7bff", h: [178, 252], s: .3, v: .16 }, { k: "pink", n: "وردي أو بنفسجي", c: "#e65cc8", h: [262, 341], s: .2, v: .25 },
];
// how much of the picture has the colour (0…1); with mask, everything else turns grey
export function tint(d, C, mask) {
  const [a, b] = C.h, n = d.length / 4; let k = 0; for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, e = d[i + 2] / 255, mx = Math.max(r, g, e), mn = Math.min(r, g, e), q = mx - mn; let h = 0; if (q > .001) { h = mx === r ? (g - e) / q % 6 : mx === g ? (e - r) / q + 2 : (r - g) / q + 4; h = (h * 60 + 360) % 360; } const ok = q / (mx + .001) >= C.s && mx >= C.v && (a < b ? h >= a && h <= b : h >= a || h <= b); if (ok) k++; else if (mask) { const y = Math.round((r * .3 + g * .59 + e * .11) * 150 + 42); d[i] = d[i + 1] = d[i + 2] = y; } } return k / n;
}
export const VOTES = [
  ["أغرب شي في المطبخ", "🛸", 0], ["أقدم شي في البيت", "🏺", 4], ["أصغر شي تلقونه", "🔬", 4], ["شي اشتريتوه وما استخدمتوه", "🏷️", 4], ["شي يشبه حرف من الحروف", "🔤", 4], ["شي لو طاح يسوي أعلى صوت", "💥", 0], ["شي ريحته حلوة", "🌸", 4], ["أنعم شي في البيت", "☁️", 2], ["شي شكله دائرة كاملة", "⭕", 4],
  ["شي يستحق يكون في متحف", "🏛️", 1], ["شي يشبه سفينة فضاء", "🚀", 0], ["أحلى هدية من أغراض البيت", "🎁", 4], ["شي يخوّف إذا طفت الأنوار", "🌑", 4], ["برج من ثلاثة أشياء فوق بعض", "🗼", 4], ["أغرب ظل على الجدار", "🌗", 4], ["شي كل ألوانه فاقعة", "🌈", 4], ["أكثر شي مرتّب في البيت", "✨", 2], ["شي ما تعرفون وش اسمه", "❓", 4], ["شي ثقيل على قدّه", "🧱", 4], ["شي يلمع", "💎", 4], ["شكل حلو من ملاعق وصحون", "🎨", 0], ["شي من رحلة أو سفرة", "🧳", 1], ["أحلى زاوية في البيت", "🏠", 1], ["شي له قصة", "📖", 4],
];
// what the robot says when it sees something else
const L = "cup=كوب|coffee mug=كوب|espresso=قهوة|goblet=كاس|wine glass=كاس|beer glass=كاس|measuring cup=كوب قياس|spoon=ملعقة|wooden spoon=ملعقة|ladle=مغرفة|spatula=ملعقة قلي|fork=شوكة|knife=سكين|cleaver=ساطور|bowl=زبدية|soup bowl=زبدية شوربة|mixing bowl=زبدية|plate=صحن|frying pan=مقلاة|wok=مقلاة|caldron=قدر|Crock Pot=قدر|Dutch oven=قدر|strainer=مصفاة|teapot=براد شاي|coffeepot=دلة|pitcher=إبريق|water jug=إبريق|whiskey jug=جرّة|espresso maker=آلة قهوة|bottle=قارورة|water bottle=قارورة|pop bottle=قارورة|beer bottle=قارورة|refrigerator=ثلاجة|vending machine=آلة بيع|microwave=ميكرويف|oven=فرن|stove=فرن|toaster=محمصة|rotisserie=فرن|dishwasher=غسالة صحون|banana=موزة|apple=تفاحة|Granny Smith=تفاحة|orange=برتقالة|lemon=ليمونة|strawberry=فراولة|pineapple=أناناس|pomegranate=رمانة|fig=تين|cucumber=خيارة|zucchini=كوسة|bell pepper=فلفل|cauliflower=زهرة|head cabbage=ملفوف|artichoke=خرشوف|mushroom=فطر|broccoli=بروكلي|carrot=جزرة|pizza=بيتزا|hot dog=هوت دوق|hotdog=هوت دوق|cheeseburger=برجر|sandwich=ساندويتش|donut=دونات|cake=كيكة|ice cream=آيس كريم|bagel=خبز|French loaf=خبز|pretzel=بريتزل|burrito=ساندويتش|guacamole=صلصة|chocolate sauce=شوكولاتة|corn=ذرة|plastic bag=كيس|packet=كيس|ashcan=سلة زبالة|bucket=سطل|barrel=برميل|crate=صندوق|carton=كرتون|broom=مكنسة|vacuum=مكنسة كهرباء|swab=ممسحة|plunger=مسلكة|remote=ريموت|remote control=ريموت|cell phone=جوال|cellular telephone=جوال|dial telephone=تلفون قديم|pay-phone=تلفون عمومي|hand-held computer=جهاز صغير|iPod=مشغّل أغاني|tv=تلفزيون|television=تلفزيون|monitor=شاشة|screen=شاشة|home theater=سينما|desktop computer=كمبيوتر|laptop=لابتوب|notebook=لابتوب|computer keyboard=كيبورد|typewriter keyboard=كيبورد|keyboard=كيبورد|space bar=كيبورد|mouse=ماوس|printer=طابعة|modem=مودم|joystick=يد ألعاب|couch=كنبة|studio couch=كنبة|chair=كرسي|folding chair=كرسي|rocking chair=كرسي هزاز|barber chair=كرسي حلاق|throne=عرش|bench=مقعد|dining table=طاولة|desk=مكتب|book=كتاب|book jacket=كتاب|comic book=مجلة|binder=ملف|menu=منيو|crossword puzzle=كلمات متقاطعة|clock=ساعة|analog clock=ساعة|wall clock=ساعة جدار|digital clock=ساعة|digital watch=ساعة|stopwatch=ساعة|hourglass=ساعة رملية|magnetic compass=بوصلة|barometer=مقياس|potted plant=زرعة|pot=أصيص زرع|vase=مزهرية|doormat=دعّاسة|prayer rug=سجادة|quilt=لحاف|pillow=مخدة|bed=سرير|four-poster=سرير|crib=سرير بيبي|sleeping bag=كيس نوم|loudspeaker=سماعة|radio=راديو|cassette player=مسجل|CD player=مشغّل سيدي|table lamp=أباجورة|lampshade=أباجورة|spotlight=كشّاف|torch=شعلة|candle=شمعة|shower curtain=ستارة|window shade=ستارة|theater curtain=ستارة مسرح|window screen=شباك|sliding door=باب|sock=شراب|jersey=تيشيرت|sweatshirt=بلوزة|cardigan=بلوزة|jean=بنطلون|suit=بدلة|abaya=عباية|backpack=شنطة ظهر|handbag=شنطة|purse=شنطة|mailbag=شنطة|suitcase=شنطة سفر|wallet=محفظة|sunglasses=نظارة شمس|sunglass=نظارة شمس|loupe=عدسة مكبرة|perfume=عطر|lotion=كريم|hair spray=بخاخ شعر|lipstick=روج|face powder=بودرة|sunscreen=واقي شمس|wardrobe=دولاب|china cabinet=دولاب صحون|medicine chest=دولاب|chiffonier=أدراج|file=أدراج|bookcase=مكتبة|bookshop=مكتبة|running shoe=جزمة رياضة|Loafer=جزمة|clog=قبقاب|cowboy boot=جزمة كاوبوي|sandal=صندل|switch=مفتاح النور|ballpoint=قلم|fountain pen=قلم|quill=ريشة|rubber eraser=مسّاحة|pencil box=مقلمة|pencil sharpener=براية|ruler=مسطرة|rule=مسطرة|slide rule=مسطرة|envelope=ظرف|sports ball=كورة|soccer ball=كورة|volleyball=كورة طائرة|basketball=كورة سلة|tennis ball=كورة تنس|ping-pong ball=كورة طاولة|golf ball=كورة جولف|balloon=بالون|toilet tissue=مناديل|paper towel=مناديل|soap dispenser=صابون|pill bottle=علبة دواء|toothbrush=فرشة أسنان|paintbrush=فرشة رسم|bath towel=منشفة|sink=مغسلة|washbasin=مغسلة|tub=بانيو|bathtub=بانيو|toilet=كرسي حمام|toilet seat=كرسي حمام|washer=غسالة|iron=مكواة|hair drier=استشوار|hand blower=استشوار|scissors=مقص|umbrella=مظلة|electric fan=مروحة|space heater=دفاية|radiator=دفاية|hammer=مطرقة|screwdriver=مفك|power drill=دريل|screw=برغي|nail=مسمار|can opener=فتّاحة علب|corkscrew=فتّاحة|padlock=قفل|combination lock=قفل أرقام|safety pin=دبوس|necklace=عقد|hair slide=مشبك شعر|whistle=صافرة|microphone=مايك|guitar=قيتار|electric guitar=قيتار|acoustic guitar=قيتار|drum=طبل|maraca=خشخيشة|car=سيارة|bicycle=دراجة|motorcycle=دباب|airplane=طيارة|bus=باص|train=قطار|truck=شاحنة|boat=قارب|traffic light=إشارة مرور|fire hydrant=طفاية شارع|stop sign=لوحة قف|frisbee=صحن طائر|skateboard=لوح تزلج|surfboard=لوح موج|kite=طيارة ورق|spaceship=سفينة فضاء|space shuttle=مكوك فضاء|parachute=مظلة طيران|volcano=بركان|castle=قلعة|lighthouse=منارة|igloo=بيت ثلج|pirate=سفينة قراصنة|submarine=غواصة|tank=دبابة|shield=درع|crash helmet=خوذة|football helmet=خوذة|crown=تاج|mask=قناع|teddy bear=لعبة محشوة|teddy=لعبة محشوة|jigsaw puzzle=بازل|web site=موقع|matchstick=عود كبريت|lighter=ولّاعة|binoculars=منظار|tripod=حامل كاميرا|reflex camera=كاميرا|Polaroid camera=كاميرا|lens cap=غطا عدسة|projector=بروجكتر|mailbox=صندوق بريد|birdhouse=بيت عصافير|tile roof=سقف|manhole cover=غطا بيارة|spider web=بيت عنكبوت|honeycomb=خلية عسل|maze=متاهة|wool=صوف|velvet=مخمل|Band Aid=لصق جروح|syringe=إبرة|thimble=كشتبان|sewing machine=مكينة خياطة|hook=خطاف|coil=زنبرك|chain=سلسلة|knot=عقدة|bath tub=بانيو|shopping basket=سلة|hamper=سلة ملابس|tray=صينية|cocktail shaker=خلّاط";
export const NAMES = Object.fromEntries(L.split("|").map(s => s.split("=")));
const sum = (r, L) => r.cls.filter(c => L.includes(c.n)).reduce((s, c) => s + c.s, 0);
// is the thing on the picture? {ok, p: 0…1, see: what the robot sees instead}
export function verdictOf(t, r) {
  const d = Math.max(0, ...r.det.filter(x => t.d.includes(x.n)).map(x => x.s)), c = sum(r, t.c), first = r.cls[0] && t.c.includes(r.cls[0].n), ok = d >= .32 || c >= .17 || first && c >= .09 || d >= .22 && c >= .04; if (ok) return { ok: true, p: Math.min(.99, .62 + Math.max(d, c) * .42) };
  const L = [...r.det.filter(x => x.s >= .36 && NAMES[x.n]), ...r.cls.filter(x => x.s >= .1 && NAMES[x.n])].sort((a, b) => b.s - a.s); return { ok: false, p: Math.max(d, c), see: L[0] ? NAMES[L[0].n] : "", man: r.det.some(x => x.n === "person" && x.s > .6) };
}
