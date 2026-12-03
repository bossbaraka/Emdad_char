import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "emdad.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = OFF");
db.exec(fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));

const now = () => new Date().toISOString();
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString();
const id = (p, n) => `${p}_${n}`;

// ---- identity -------------------------------------------------------------
const PERMS = [
  ["projects.create","Create projects","إنشاء مشاريع"],["projects.update","Update projects","تعديل المشاريع"],
  ["projects.publish","Publish projects","نشر المشاريع"],["programs.manage","Manage programs","إدارة البرامج"],
  ["campaigns.manage","Manage campaigns","إدارة الحملات"],["donations.view","View donations","عرض التبرعات"],
  ["donations.refund","Refund donations","استرداد التبرعات"],["reports.manage","Manage reports","إدارة التقارير"],
  ["beneficiaries.view","View beneficiaries","عرض المستفيدين"],["beneficiaries.update","Update beneficiaries","تعديل المستفيدين"],
  ["volunteers.manage","Manage volunteers","إدارة المتطوعين"],["content.create","Create content","إنشاء محتوى"],
  ["content.update","Update content","تعديل المحتوى"],["content.publish","Publish content","نشر المحتوى"],
  ["content.approve","Approve content","اعتماد المحتوى"],["media.manage","Manage media","إدارة الوسائط"],
  ["partners.manage","Manage partners","إدارة الشركاء"],["inquiries.manage","Manage inquiries","إدارة الاستفسارات"],
  ["users.manage","Manage users","إدارة المستخدمين"],["settings.manage","Manage settings","إدارة الإعدادات"],
  ["audit.view","View audit log","عرض سجل التدقيق"],
];
const ROLES = [
  ["SUPER_ADMIN","Super Administrator","مدير عام أعلى"],["ADMIN","Administrator","مدير"],
  ["PROJECT_MANAGER","Project Manager","مدير مشاريع"],["FINANCE_MANAGER","Finance Manager","مدير مالي"],
  ["MEDIA_MANAGER","Media Manager","مدير إعلامي"],["CONTENT_EDITOR","Content Editor","محرّر محتوى"],
];
const ROLE_PERMS = {
  SUPER_ADMIN: PERMS.map(p => p[0]),
  ADMIN: PERMS.map(p => p[0]).filter(k => k !== "settings.manage"),
  PROJECT_MANAGER: ["projects.create","projects.update","projects.publish","programs.manage","beneficiaries.view","beneficiaries.update","reports.manage"],
  FINANCE_MANAGER: ["donations.view","donations.refund","reports.manage","audit.view"],
  MEDIA_MANAGER: ["media.manage","content.create","content.update","partners.manage"],
  CONTENT_EDITOR: ["content.create","content.update"],
};

db.prepare("DELETE FROM role_permissions").run();
db.prepare("DELETE FROM sessions").run();
db.prepare("DELETE FROM users").run();
db.prepare("DELETE FROM roles").run();
db.prepare("DELETE FROM permissions").run();

const insRole = db.prepare("INSERT INTO roles (id,name,label_en,label_ar) VALUES (?,?,?,?)");
for (const [n,l_en,l_ar] of ROLES) insRole.run(id("role",n.toLowerCase()), n, l_en, l_ar);
const insPerm = db.prepare("INSERT INTO permissions (id,key,label_en,label_ar) VALUES (?,?,?,?)");
for (const [k,l_en,l_ar] of PERMS) insPerm.run(id("perm",k.replace(".","_")), k, l_en, l_ar);
const link = db.prepare("INSERT INTO role_permissions (role_id,permission_id) VALUES (?,?)");
for (const [role, keys] of Object.entries(ROLE_PERMS))
  for (const k of keys) link.run(id("role",role.toLowerCase()), id("perm",k.replace(".","_")));

const insUser = db.prepare("INSERT INTO users (id,email,password_hash,name,role_id,active,created_at) VALUES (?,?,?,?,?,1,?)");
const users = [
  ["admin@emdad.org","Admin123!","Layla Hassan","SUPER_ADMIN"],
  ["projects@emdad.org","Project123!","Yousef Al-Najjar","PROJECT_MANAGER"],
  ["finance@emdad.org","Finance123!","Rania Abu Samra","FINANCE_MANAGER"],
  ["editor@emdad.org","Editor123!","Omar Khalil","CONTENT_EDITOR"],
  ["media@emdad.org","Media123!","Salma Zaqout","MEDIA_MANAGER"],
  ["ops@emdad.org","Admin123!","Tareq Barghouti","ADMIN"],
];
for (const [email, pw, name, role] of users)
  insUser.run(id("usr",email.split("@")[0]), email, bcrypt.hashSync(pw, 10), name, id("role",role.toLowerCase()), now());

// ---- organization ---------------------------------------------------------
db.prepare("DELETE FROM organizations").run();
db.prepare(`INSERT INTO organizations (id,name_en,name_ar,mission_en,mission_ar,vision_en,vision_ar,email,phone,address_en,address_ar,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run("org_main",
  "Emdad Charitable Foundation","مؤسسة إمداد الخيرية",
  "We deliver principled humanitarian assistance across Gaza — food, shelter, health and education — restoring dignity to families affected by crisis.",
  "نقدّم مساعدات إنسانية وفق المبادئ في قطاع غزة — الغذاء والمأوى والصحة والتعليم — لإعادة الكرامة للأسر المتأثرة بالأزمات.",
  "A Gaza where every family lives in safety, with access to food, healthcare, education and opportunity.",
  "غزة يعيش فيها كل بيت بأمان، مع إمكانية الحصول على الغذاء والرعاية الصحية والتعليم والفرص.",
  "info@emdad.org","+970 8 282 4400",
  "Al-Rimal Street, Gaza City, Gaza Strip","شارع الرمال، مدينة غزة، قطاع غزة", now());

// ---- sectors --------------------------------------------------------------
for (const table of ["activities","donations","beneficiaries","campaigns","reports","projects"]) {
  try { db.prepare(`DELETE FROM ${table}`).run(); } catch {}
}
db.prepare("DELETE FROM programs").run();
db.prepare("DELETE FROM sectors").run();
const sectors = [
  ["food-security","Food Security","الأمن الغذائي"],
  ["health","Health & Nutrition","الصحة والتغذية"],
  ["shelter","Shelter & NFIs","المأوى والمواد غير الغذائية"],
  ["education","Education","التعليم"],
  ["water-sanitation","Water & Sanitation","المياه والصرف الصحي"],
  ["protection","Protection","الحماية"],
];
const insSector = db.prepare("INSERT INTO sectors (id,slug,name_en,name_ar) VALUES (?,?,?,?)");
for (const [slug,en,ar] of sectors) insSector.run(id("sec",slug), slug, en, ar);

// ---- programs -------------------------------------------------------------
db.prepare("DELETE FROM programs").run();
const insProgram = db.prepare(`INSERT INTO programs (id,slug,title_en,title_ar,desc_en,desc_ar,objectives_en,objectives_ar,sector_id,status,published,created_at,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const programs = [
  ["prg_food","gaza-food-security","Gaza Food Security Program","برنامج الأمن الغذائي في غزة",
   "A multi-year program providing monthly food parcels, hot meals and emergency cash assistance to families facing acute food insecurity across the Gaza Strip.",
   "برنامج متعدد السنوات يوفّر سلالًا غذائية شهرية ووجبات ساخنة ومساعدة نقدية طارئة للأسر التي تواجه انعدامًا حادًا في الأمن الغذائي في قطاع غزة.",
   "Reach 45,000 people with monthly food assistance. Establish community kitchens in four governorates. Transition 30% of beneficiaries to cash-based assistance.",
   "الوصول إلى 45,000 شخص بمساعدة غذائية شهرية. إنشاء مطابخ مجتمعية في أربع محافظات. تحويل 30% من المستفيدين إلى المساعدة النقدية.",
   "sec_food-security","ACTIVE",1],
  ["prg_health","primary-healthcare","Primary Healthcare Program","برنامج الرعاية الصحية الأولية",
   "Mobile clinics, maternal care and essential medicines reaching communities with limited access to functioning health facilities.",
   "عيادات متنقلة ورعاية أمومة وأدوية أساسية تصل إلى المجتمعات ذات الوصول المحدود إلى المرافق الصحية العاملة.",
   "Operate six mobile clinics. Provide antenatal care to 4,000 women. Supply 12 primary care points with essential medicines.",
   "تشغيل ست عيادات متنقلة. تقديم رعاية ما قبل الولادة لـ 4,000 امرأة. تزويد 12 نقطة رعاية أولية بالأدوية الأساسية.",
   "sec_health","ACTIVE",1],
  ["prg_education","education-recovery","Education Recovery Program","برنامج استعادة التعليم",
   "Catch-up classes, learning kits and safe study spaces for children whose schooling has been interrupted.",
   "صفوف تعويضية وحقائب تعليمية ومساحات دراسة آمنة للأطفال الذين انقطع تعليمهم.",
   "Enroll 8,000 children in catch-up education. Distribute 10,000 learning kits. Establish 20 safe study spaces.",
   "تسجيل 8,000 طفل في التعليم التعويضي. توزيع 10,000 حقيبة تعليمية. إنشاء 20 مساحة دراسة آمنة.",
   "sec_education","ACTIVE",1],
  ["prg_shelter","emergency-shelter","Emergency Shelter Program","برنامج المأوى الطارئ",
   "Emergency shelter kits, tent reinforcement and transitional shelter for displaced families.",
   "حقائب مأوى طارئة وتدعيم الخيام ومأوى انتقالي للأسر النازحة.",
   "Provide shelter kits to 3,500 households. Reinforce 1,200 tents before winter. Deliver transitional shelter to 400 families.",
   "توفير حقائب مأوى لـ 3,500 أسرة. تدعيم 1,200 خيمة قبل الشتاء. توفير مأوى انتقالي لـ 400 أسرة.",
   "sec_shelter","ACTIVE",1],
  ["prg_wash","water-sanitation","Water & Sanitation Program","برنامج المياه والصرف الصحي",
   "Safe water access, hygiene promotion and sanitation rehabilitation in overcrowded displacement sites.",
   "الوصول إلى مياه آمنة وتعزيز النظافة وإعادة تأهيل الصرف الصحي في مواقع النزوح المزدحمة.",
   "Truck 2 million litres of safe water. Rehabilitate 60 water points. Reach 25,000 people with hygiene promotion.",
   "نقل مليوني لتر من المياه الآمنة. إعادة تأهيل 60 نقطة مياه. الوصول إلى 25,000 شخص بتعزيز النظافة.",
   "sec_water-sanitation","ACTIVE",1],
];
for (const p of programs) insProgram.run(p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],p[9],p[10],now(),now());

// ---- projects -------------------------------------------------------------
db.prepare("DELETE FROM projects").run();
const insProject = db.prepare(`INSERT INTO projects (id,slug,title_en,title_ar,desc_en,desc_ar,sector_id,program_id,location,start_date,end_date,status,
  target_beneficiaries,budget,raised,spent,verified_spent,progress,image_url,published,created_at,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const projects = [
  ["prj_food_parcels","monthly-food-parcels","Monthly Food Parcels — North Gaza","سلال غذائية شهرية — شمال غزة",
   "Monthly food parcels containing staples for a family of six, distributed through community committees in Beit Lahia and Jabalia.",
   "سلال غذائية شهرية تحتوي على المواد الأساسية لأسرة من ستة أفراد، تُوزّع عبر لجان مجتمعية في بيت لاهيا وجباليا.",
   "sec_food-security","prg_food","North Gaza",day(-120),day(240),"ACTIVE",4200,480000,312400,201000,1,68,
   "https://images.unsplash.com/photo-1593113646773-028c64a8f1b8?w=1200&q=70"],
  ["prj_community_kitchens","community-kitchens","Community Kitchens Initiative","مبادرة المطابخ المجتمعية",
   "Four community kitchens serving 1,800 hot meals daily to displaced families in Deir al-Balah and Khan Younis.",
   "أربعة مطابخ مجتمعية تقدّم 1,800 وجبة ساخنة يوميًا للأسر النازحة في دير البلح وخان يونس.",
   "sec_food-security","prg_food","Deir al-Balah",day(-90),day(180),"ACTIVE",5600,260000,198500,143200,1,74,
   "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=1200&q=70"],
  ["prj_mobile_clinics","mobile-clinics","Mobile Clinics — Middle Area","عيادات متنقلة — المنطقة الوسطى",
   "Three mobile clinics providing primary care, chronic disease management and maternal health services.",
   "ثلاث عيادات متنقلة تقدّم الرعاية الأولية وإدارة الأمراض المزمنة وخدمات صحة الأمومة.",
   "sec_health","prg_health","Middle Area",day(-150),day(200),"ACTIVE",8600,340000,221000,158000,1,62,
   "https://images.unsplash.com/photo-1584515933487-779824d29309?w=1200&q=70"],
  ["prj_maternal","maternal-health","Maternal Health Support","دعم صحة الأمومة",
   "Antenatal and postnatal care, safe delivery kits and newborn screening for expectant mothers.",
   "رعاية ما قبل وبعد الولادة وحقائب الولادة الآمنة وفحص حديثي الولادة للأمهات الحوامل.",
   "sec_health","prg_health","Gaza City",day(-200),day(-20),"COMPLETED",2400,150000,150000,144800,1,100,
   "https://images.unsplash.com/photo-1632053002928-1919f3d9cbe3?w=1200&q=70"],
  ["prj_catchup","catch-up-education","Catch-up Education Classes","صفوف التعليم التعويضي",
   "Accelerated learning classes in Arabic, mathematics and science for children who missed two or more school years.",
   "صفوف تعليمية معجّلة في اللغة العربية والرياضيات والعلوم للأطفال الذين فقدوا عامين دراسيين أو أكثر.",
   "sec_education","prg_education","Gaza City",day(-100),day(260),"ACTIVE",3200,210000,132700,88000,0,55,
   "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&q=70"],
  ["prj_learning_kits","learning-kits","Learning Kits Distribution","توزيع الحقائب التعليمية",
   "Distribution of school bags, stationery and age-appropriate reading materials to 10,000 children.",
   "توزيع حقائب مدرسية وأدوات قرطاسية ومواد قراءة مناسبة للأعمار على 10,000 طفل.",
   "sec_education","prg_education","Khan Younis",day(-60),day(120),"ACTIVE",10000,120000,74500,40000,0,48,
   "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=1200&q=70"],
  ["prj_shelter_kits","shelter-kits","Winter Shelter Kits","حقائب المأوى الشتوية",
   "Thermal blankets, tarpaulins, mattresses and winter clothing for households in informal displacement sites.",
   "بطانيات حرارية ومشمعات ومراتب وملابس شتوية للأسر في مواقع النزوح غير الرسمية.",
   "sec_shelter","prg_shelter","Rafah",day(-45),day(90),"ACTIVE",3500,420000,268900,175400,1,64,
   "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=1200&q=70"],
  ["prj_water_trucking","water-trucking","Emergency Water Trucking","نقل المياه الطارئ",
   "Daily water trucking to 42 displacement sites, providing a minimum of 15 litres per person per day.",
   "نقل مياه يومي إلى 42 موقع نزوح، بما يوفّر 15 لترًا على الأقل للشخص يوميًا.",
   "sec_water-sanitation","prg_wash","Gaza Strip",day(-80),day(220),"ACTIVE",25000,390000,301200,214000,1,77,
   "https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=1200&q=70"],
  ["prj_wash_rehab","wash-rehabilitation","WASH Infrastructure Rehabilitation","إعادة تأهيل البنية التحتية للمياه",
   "Rehabilitation of damaged water and sanitation infrastructure in three neighbourhoods.",
   "إعادة تأهيل البنية التحتية المتضررة للمياه والصرف الصحي في ثلاث أحياء.",
   "sec_water-sanitation","prg_wash","Gaza City",day(30),day(400),"PLANNED",12000,650000,0,0,0,0,
   "https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=1200&q=70"],
];
for (const p of projects) insProject.run(...p, 1, now(), now());

// ---- activities -----------------------------------------------------------
db.prepare("DELETE FROM activities").run();
const insAct = db.prepare("INSERT INTO activities (id,project_id,title_en,title_ar,desc_en,desc_ar,status) VALUES (?,?,?,?,?,?,?)");
const acts = [
  ["act_1","prj_food_parcels","Household verification","التحقق من الأسر","Community committee verifies household eligibility and family size.","تتحقق اللجنة المجتمعية من أهلية الأسرة وحجمها.","COMPLETED"],
  ["act_2","prj_food_parcels","Monthly distribution cycle","دورة التوزيع الشهرية","Parcels distributed on the 5th of each month at four distribution points.","تُوزّع السلال في الخامس من كل شهر في أربع نقاط توزيع.","ACTIVE"],
  ["act_3","prj_food_parcels","Post-distribution monitoring","الرصد بعد التوزيع","Follow-up household visits to confirm receipt and usage.","زيارات متابعة للأسر للتأكد من الاستلام والاستخدام.","ACTIVE"],
  ["act_4","prj_mobile_clinics","Clinic scheduling","جدولة العيادات","Fixed weekly route across six sites.","مسار أسبوعي ثابت عبر ستة مواقع.","ACTIVE"],
  ["act_5","prj_mobile_clinics","Chronic medication refill","تجديد أدوية الأمراض المزمنة","Monthly refill for hypertension and diabetes patients.","تجديد شهري لمرضى ارتفاع الضغط والسكري.","ACTIVE"],
  ["act_6","prj_catchup","Teacher recruitment","تعيين المعلمين","Hiring and training 64 teachers from the local community.","تعيين وتدريب 64 معلمًا من المجتمع المحلي.","COMPLETED"],
  ["act_7","prj_catchup","Accelerated curriculum delivery","تقديم المنهج المعجّل","Two-shift daily classes in rented community spaces.","صفوف بفترتين يوميًا في مساحات مجتمعية مستأجرة.","ACTIVE"],
  ["act_8","prj_water_trucking","Site water committees","لجان المياه في المواقع","Trained committees manage distribution and report gaps.","لجان مدرّبة تدير التوزيع وتبلّغ عن الفجوات.","ACTIVE"],
];
for (const a of acts) insAct.run(...a);

// ---- campaigns ------------------------------------------------------------
db.prepare("DELETE FROM campaigns").run();
const insCamp = db.prepare(`INSERT INTO campaigns (id,slug,title_en,title_ar,desc_en,desc_ar,target,deadline,status,image_url,project_id,created_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
const campaigns = [
  ["cmp_winter","winter-emergency-appeal","Winter Emergency Appeal","نداء الطوارئ الشتوي",
   "Families in displacement sites are facing cold and rain with inadequate shelter. Your donation provides thermal blankets, waterproof tarpaulins and winter clothing.",
   "تواجه الأسر في مواقع النزوح البرد والمطر بمأوى غير كافٍ. تبرعك يوفّر بطانيات حرارية ومشمعات عازلة وملابس شتوية.",
   500000,day(45),"ACTIVE","https://images.unsplash.com/photo-1518398046578-8cca57782e17?w=1200&q=70","prj_shelter_kits"],
  ["cmp_meals","hot-meals-ramadan","Hot Meals for Families","وجبات ساخنة للأسر",
   "Our community kitchens serve 1,800 hot meals every day. A donation of $15 provides ten meals.",
   "مطابخنا المجتمعية تقدّم 1,800 وجبة ساخنة يوميًا. تبرّع بقيمة 15 دولارًا يوفّر عشر وجبات.",
   260000,day(60),"ACTIVE","https://images.unsplash.com/photo-1593113598332-cd288d649433?w=1200&q=70","prj_community_kitchens"],
  ["cmp_water","clean-water-gaza","Clean Water for Gaza","مياه نظيفة لغزة",
   "Water trucking keeps 42 displacement sites supplied. Fund a week of water for an entire site.",
   "نقل المياه يوفّر الإمداد لـ 42 موقع نزوح. موّل أسبوعًا من المياه لموقع كامل.",
   390000,day(80),"ACTIVE","https://images.unsplash.com/photo-1594398901394-4e34939a4fd0?w=1200&q=70","prj_water_trucking"],
  ["cmp_school","back-to-learning","Back to Learning","العودة إلى التعليم",
   "Learning kits and catch-up classes for children who have missed years of school.",
   "حقائب تعليمية وصفوف تعويضية للأطفال الذين فقدوا سنوات من التعليم.",
   210000,day(100),"ACTIVE","https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1200&q=70","prj_catchup"],
  ["cmp_general","general-fund","General Fund","الصندوق العام",
   "Unrestricted giving, allocated by our programs committee to the areas of greatest assessed need.",
   "تبرّع غير مقيّد، تُخصّصه لجنة البرامج لدينا للمجالات الأكثر حاجةً وفق التقييم.",
   1000000,null,"ACTIVE",null,null],
  ["cmp_closed","maternal-health-appeal","Maternal Health Appeal (closed)","نداء صحة الأمومة (مغلق)",
   "Completed appeal that funded antenatal care for 2,400 mothers.",
   "نداء مكتمل موّل رعاية ما قبل الولادة لـ 2,400 أم.",
   150000,day(-25),"COMPLETED","https://images.unsplash.com/photo-1527613426441-4da17471b66d?w=1200&q=70","prj_maternal"],
];
for (const c of campaigns) insCamp.run(...c, now());

// ---- donors + donations + payments ---------------------------------------
db.prepare("DELETE FROM donations").run();
db.prepare("DELETE FROM payments").run();
db.prepare("DELETE FROM donors").run();
const insDonor = db.prepare("INSERT INTO donors (id,name,email,created_at) VALUES (?,?,?,?)");
const insPay = db.prepare("INSERT INTO payments (id,stripe_id,amount,currency,status,type,created_at) VALUES (?,?,?,?,?,?,?)");
const insDon = db.prepare(`INSERT INTO donations (id,amount,currency,type,status,donor_id,donor_name,donor_email,project_id,campaign_id,payment_id,receipt_sent,reference,created_at,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

const donorSeed = [
  ["dnr_1","Sarah Mitchell","sarah.mitchell@example.org"],
  ["dnr_2","Ahmed Khalidi","ahmed.khalidi@example.org"],
  ["dnr_3","Nordic Aid Foundation","grants@nordicaid.example.org"],
  ["dnr_4","Fatima Al-Zahra","fatima.z@example.org"],
  ["dnr_5","James O'Connor","j.oconnor@example.org"],
  ["dnr_6","Amina Yusuf","amina.yusuf@example.org"],
];
for (const d of donorSeed) insDonor.run(d[0], d[1], d[2], day(-90));

// Deterministic-ish spread of confirmed donations that add up to the project raised totals.
function seedDonations(projectId, campaignId, total, count, startIdx) {
  const per = Math.floor(total / count);
  let remaining = total;
  for (let i = 0; i < count; i++) {
    const amount = i === count - 1 ? remaining : per + (i % 3 === 0 ? 2500 : i % 3 === 1 ? -1500 : 0);
    remaining -= amount;
    const n = startIdx + i;
    const donor = donorSeed[n % donorSeed.length];
    const payId = id("pay",`seed${n}`);
    insPay.run(payId, `pi_seed_${n}`, amount, "USD", "SUCCEEDED", "PAYMENT_INTENT", day(-80 + i));
    insDon.run(id("don",`seed${n}`), amount, "USD", projectId ? "PROJECT" : "GENERAL", "SUCCEEDED",
      donor[0], donor[1], donor[2], projectId, campaignId, payId, 1, `DN-SEED-${n}`, day(-80 + i), day(-80 + i));
    total += 0;
  }
}

let seq = 1;
const donationPlan = [
  ["prj_food_parcels","cmp_general",312400,12],
  ["prj_community_kitchens","cmp_meals",198500,9],
  ["prj_mobile_clinics",null,221000,8],
  ["prj_maternal","cmp_closed",150000,6],
  ["prj_catchup","cmp_school",132700,7],
  ["prj_learning_kits",null,74500,5],
  ["prj_shelter_kits","cmp_winter",268900,10],
  ["prj_water_trucking","cmp_water",301200,11],
];
for (const [projectId, campaignId, total, count] of donationPlan) {
  seedDonations(projectId, campaignId, total, count, seq);
  seq += count;
}
// general fund donations (no project)
seedDonations(null, "cmp_general", 184500, 8, seq); seq += 8;
// pending + failed examples
insDon.run(id("don","pending1"), 15000, "USD", "PROJECT", "PENDING", "dnr_1", "Sarah Mitchell", "sarah.mitchell@example.org",
  "prj_shelter_kits", "cmp_winter", null, 0, "DN-SEED-PEND1", day(-1), day(-1));
insDon.run(id("don","failed1"), 5000, "USD", "GENERAL", "FAILED", "dnr_2", "Ahmed Khalidi", "ahmed.khalidi@example.org",
  null, null, null, 0, "DN-SEED-FAIL1", day(-2), day(-2));

// recompute raised from donations for accuracy
db.prepare(`UPDATE projects SET raised = (SELECT COALESCE(SUM(amount),0) FROM donations d WHERE d.project_id = projects.id AND d.status='SUCCEEDED')`).run();

// ---- beneficiaries --------------------------------------------------------
db.prepare("DELETE FROM beneficiaries").run();
const insBen = db.prepare(`INSERT INTO beneficiaries (id,full_name,national_id,phone,family_size,status,notes,project_id,created_at)
  VALUES (?,?,?,?,?,?,?,?,?)`);
const families = [
  ["Um Mohammed Abu Nasser","900123456",7,"ASSISTED","prj_food_parcels","Widowed, seven dependants, no income. Priority for monthly parcel."],
  ["Khaled Salim Al-Agha","900234567",6,"ASSISTED","prj_shelter_kits","Tent damaged in storm; shelter kit delivered in second cycle."],
  ["Huda Yasser Shaheen","900345678",5,"ASSESSED","prj_mobile_clinics","Chronic hypertension, monthly medication refill required."],
  ["Samir Taleb Al-Halabi","900456789",9,"ASSISTED","prj_food_parcels","Nine dependants, two children under five."],
  ["Nadia Fuad Al-Rantisi","900567890",4,"REGISTERED","prj_catchup","Two children out of school for 18 months."],
  ["Abdullah Mahmoud Diab","900678901",8,"ASSISTED","prj_water_trucking","Household in site with irregular water supply."],
  ["Iman Suleiman Baroud","900789012",6,"ASSESSED","prj_mobile_clinics","Pregnant, third trimester; antenatal follow-up."],
  ["Yousef Kamal Abu Odeh","900890123",3,"CLOSED","prj_maternal","Case closed after successful delivery and postnatal care."],
  ["Mariam Nabil Al-Masri","900901234",5,"ASSISTED","prj_learning_kits","Three school-age children, learning kits distributed."],
  ["Rami Adnan Al-Bursh","900012345",10,"REGISTERED","prj_food_parcels","Large household, recently displaced from north."],
  ["Salwa Hatem Shurrab","900112233",4,"ASSISTED","prj_community_kitchens","Elderly caregiver, receives daily hot meals."],
  ["Tamer Issam Al-Kahlout","900223344",7,"ASSESSED","prj_shelter_kits","Tent reinforcement needed before winter."],
];
families.forEach((f, i) => insBen.run(id("ben",i+1), f[0], f[1], `+9705${String(90000000 + i * 137).slice(0,8)}`, f[2], f[3], f[5], f[4], day(-70 + i * 3)));

// ---- reports --------------------------------------------------------------
db.prepare("DELETE FROM reports").run();
const insRep = db.prepare(`INSERT INTO reports (id,title_en,title_ar,type,project_id,file_url,published,created_at) VALUES (?,?,?,?,?,?,?,?)`);
const reports = [
  ["Annual Report 2024","التقرير السنوي 2024","ANNUAL",null,1,day(-300)],
  ["Audited Financial Statements 2024","البيانات المالية المدقّقة 2024","FINANCIAL",null,1,day(-290)],
  ["Food Security Program — Q3 Report","برنامج الأمن الغذائي — تقرير الربع الثالث","PROGRAM","prj_food_parcels",1,day(-60)],
  ["Mobile Clinics — Midterm Review","العيادات المتنقلة — مراجعة منتصف المدة","PROJECT","prj_mobile_clinics",1,day(-40)],
  ["WASH Response Sitrep","تقرير الوضع — استجابة المياه والصرف الصحي","PROJECT","prj_water_trucking",1,day(-20)],
  ["Maternal Health — Final Report","صحة الأمومة — التقرير النهائي","PROJECT","prj_maternal",1,day(-15)],
  ["Shelter Cluster Sitrep (internal)","تقرير مأوى (داخلي)","PROJECT","prj_shelter_kits",0,day(-10)],
];
reports.forEach((r, i) => insRep.run(id("rpt",i+1), r[0], r[1], r[2], r[3], null, r[4], r[5]));

// ---- partners -------------------------------------------------------------
db.prepare("DELETE FROM partners").run();
const insPartner = db.prepare("INSERT INTO partners (id,name_en,name_ar,desc_en,desc_ar,logo_url,category,website) VALUES (?,?,?,?,?,?,?,?)");
const partners = [
  ["UN Office for the Coordination of Humanitarian Affairs","مكتب الأمم المتحدة لتنسيق الشؤون الإنسانية",
   "Coordination and cluster participation across the Gaza response.","تنسيق ومشاركة في المجموعات القطاعية ضمن الاستجابة في غزة.","INSTITUTIONAL","https://www.unocha.org"],
  ["Norwegian Refugee Council","المجلس النرويجي للاجئين",
   "Joint shelter and WASH programming in displacement sites.","برمجة مشتركة للمأوى والمياه والصرف الصحي في مواقع النزوح.","IMPLEMENTING","https://www.nrc.no"],
  ["Islamic Relief Worldwide","الإغاثة الإسلامية العالمية",
   "Co-funding for food security and winterisation.","تمويل مشترك للأمن الغذائي والاستعداد الشتوي.","FUNDING","https://www.islamic-relief.org"],
  ["Gaza Community Mental Health Programme","برنامج غزة للصحة النفسية",
   "Psychosocial support referral pathway.","مسار إحالة للدعم النفسي والاجتماعي.","SERVICE","https://gcmhp.org"],
  ["Al-Azhar University Gaza","جامعة الأزهر غزة",
   "Research partnership on food security indicators.","شراكة بحثية في مؤشرات الأمن الغذائي.","ACADEMIC","https://www.alazhar.edu.ps"],
  ["Mediterranean Shipping Company","شركة الملاحة المتوسطية",
   "In-kind logistics support for relief cargo.","دعم لوجستي عيني لشحنات الإغاثة.","IN_KIND",null],
];
partners.forEach((p, i) => insPartner.run(id("prt",i+1), p[0], p[1], p[2], p[3], null, p[4], p[5]));

// ---- articles -------------------------------------------------------------
db.prepare("DELETE FROM articles").run();
const insArt = db.prepare(`INSERT INTO articles (id,slug,title_en,title_ar,excerpt_en,excerpt_ar,body_en,body_ar,category,tags,image_url,status,author_id,published_at,created_at,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const articles = [
  ["art_1","winter-appeal-launch","Winter appeal reaches 1,200 households in first month","نداء الشتاء يصل إلى 1,200 أسرة في الشهر الأول",
   "Our winterisation response has delivered shelter kits and thermal blankets across three governorates.",
   "أوصلت استجابتنا الشتوية حقائب مأوى وبطانيات حرارية في ثلاث محافظات.",
   "In the first month of the Winter Emergency Appeal, our field teams distributed 1,200 shelter kits across Rafah, Khan Younis and Deir al-Balah. Each kit contains thermal blankets, a waterproof tarpaulin, mattresses and winter clothing for a family of five.\n\nThe distribution was coordinated with community committees, who verified household eligibility before the kits arrived. This approach keeps the process accountable to the community and reduces duplication with other agencies.\n\nDemand continues to exceed supply. The appeal remains open, with a target of 3,500 households before the end of the season.",
   "في الشهر الأول من نداء الطوارئ الشتوي، وزّعت فرقنا الميدانية 1,200 حقيبة مأوى في رفح وخان يونس ودير البلح. تحتوي كل حقيبة على بطانيات حرارية ومشمع عازل للمياه ومراتب وملابس شتوية لأسرة من خمسة أفراد.\n\nجرى التوزيع بالتنسيق مع اللجان المجتمعية التي تحققت من أهلية الأسر قبل وصول الحقائب، ما يحفظ المساءلة أمام المجتمع ويقلّل الازدواجية مع الوكالات الأخرى.\n\nلا يزال الطلب يتجاوز العرض، والنداء مفتوح بهدف الوصول إلى 3,500 أسرة قبل نهاية الموسم.",
   "FIELD UPDATE","winter,shelter,rafah","https://images.unsplash.com/photo-1518398046578-8cca57782e17?w=1200&q=70","PUBLISHED","usr_admin",day(-6)],
  ["art_2","community-kitchens-milestone","Community kitchens serve their 500,000th meal","المطابخ المجتمعية تقدّم الوجبة رقم 500,000",
   "Four kitchens now provide 1,800 hot meals a day to displaced families.",
   "أربعة مطابخ تقدّم الآن 1,800 وجبة ساخنة يوميًا للأسر النازحة.",
   "This week our community kitchens served their 500,000th meal since opening. The kitchens are run by local cooks employed from the displaced community itself, which keeps money circulating locally and ensures the food reflects what families actually want to eat.\n\nEach kitchen operates on a fixed daily menu that rotates weekly, with a nutritionist reviewing the plan to ensure adequate protein and micronutrient content.\n\nOperating costs are covered by restricted campaign funds, and every meal is logged against the campaign it was funded from.",
   "قدّمت مطابخنا المجتمعية هذا الأسبوع الوجبة رقم 500,000 منذ افتتاحها. تُدار المطابخ بواسطة طهاة محليين من المجتمع النازح نفسه، ما يُبقي المال متداولًا محليًا ويضمن أن يعكس الطعام ما ترغب الأسر فعليًا في تناوله.\n\nيعمل كل مطبخ وفق قائمة يومية ثابتة تتغيّر أسبوعيًا، ويراجع أخصائي تغذية الخطة لضمان محتوى كافٍ من البروتين والمغذيات الدقيقة.\n\nتُغطّى تكاليف التشغيل من أموال الحملات المقيّدة، وتُسجّل كل وجبة مقابل الحملة التي موّلتها.",
   "PROGRAM NEWS","food,kitchens,nutrition","https://images.unsplash.com/photo-1593113598332-cd288d649433?w=1200&q=70","PUBLISHED","usr_editor",day(-14)],
  ["art_3","mobile-clinics-expansion","Mobile clinics expand to six sites","توسّع العيادات المتنقلة إلى ستة مواقع",
   "Two additional clinic routes now cover communities without a functioning health facility.",
   "مساران إضافيان للعيادات يغطيان الآن مجتمعات بلا مرفق صحي عامل.",
   "Our primary healthcare program has expanded from four to six mobile clinic sites. The two new routes serve communities where the nearest functioning health facility is more than forty minutes away.\n\nEach clinic is staffed by a physician, a nurse and a community health worker, and carries essential medicines for chronic disease management. Referrals for secondary care are coordinated with partner hospitals.\n\nThis expansion was funded through the Primary Healthcare Program and is reported quarterly.",
   "توسّع برنامج الرعاية الصحية الأولية لدينا من أربعة إلى ستة مواقع للعيادات المتنقلة. يخدم المساران الجديدان مجتمعات يبعد عنها أقرب مرفق صحي عامل أكثر من أربعين دقيقة.\n\nيعمل في كل عيادة طبيب وممرض وعامل صحي مجتمعي، وتوفّر أدوية أساسية لإدارة الأمراض المزمنة، وتُنسّق الإحالات للرعاية الثانوية مع مستشفيات شريكة.\n\nمُوّل هذا التوسّع عبر برنامج الرعاية الصحية الأولية ويُبلَّغ عنه ربع سنويًا.",
   "PROGRAM NEWS","health,clinics,access","https://images.unsplash.com/photo-1584515933487-779824d29309?w=1200&q=70","PUBLISHED","usr_editor",day(-28)],
  ["art_4","audited-statements-2024","2024 audited financial statements published","نشر البيانات المالية المدقّقة لعام 2024",
   "Independent auditors have issued an unqualified opinion on our 2024 accounts.",
   "أصدر المدققون المستقلون رأيًا غير متحفّظ على حساباتنا لعام 2024.",
   "Our 2024 audited financial statements are now available in the Reports section. The independent auditors issued an unqualified opinion, confirming that expenditure was incurred for the purposes intended and that restricted funds were applied to their designated programs.\n\nWe publish audited statements annually as part of our commitment to transparency. Donors with questions about specific figures are welcome to contact our finance team.",
   "تتوفر الآن بياناتنا المالية المدقّقة لعام 2024 في قسم التقارير. أصدر المدققون المستقلون رأيًا غير متحفّظ، مؤكدين أن النفقات جرى تكبّدها للأغراض المقصودة وأن الأموال المقيّدة طُبّقت على برامجها المحددة.\n\nننشر البيانات المدقّقة سنويًا ضمن التزامنا بالشفافية، ونرحّب بأسئلة المتبرعين حول أرقام محددة عبر التواصل مع الفريق المالي.",
   "TRANSPARENCY","finance,audit,governance",null,"PUBLISHED","usr_admin",day(-45)],
  ["art_5","catchup-classes-open","Catch-up classes open for 1,400 children","افتتاح صفوف تعويضية لـ 1,400 طفل",
   "Accelerated learning has begun in 18 community spaces across Gaza City.",
   "بدأ التعليم المعجّل في 18 مساحة مجتمعية في مدينة غزة.",
   "Catch-up education classes opened this week for 1,400 children who have missed two or more school years. Classes run in two shifts in rented community spaces, taught by 64 teachers recruited from the local community.\n\nThe curriculum prioritises Arabic and mathematics, with a psychosocial support component delivered weekly by trained facilitators.",
   "افتُتحت صفوف التعليم التعويضي هذا الأسبوع لـ 1,400 طفل فقدوا عامين دراسيين أو أكثر. تُدار الصفوف بفترتين في مساحات مجتمعية مستأجرة، ويُدرّسها 64 معلمًا من المجتمع المحلي.\n\nيركّز المنهج على اللغة العربية والرياضيات، مع مكوّن للدعم النفسي والاجتماعي يُقدَّم أسبوعيًا بواسطة ميسّرين مدرّبين.",
   "FIELD UPDATE","education,children","https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&q=70","PUBLISHED","usr_editor",day(-70)],
  ["art_6","draft-water-report","Draft: water quality monitoring results","مسودة: نتائج رصد جودة المياه",
   "Internal draft pending review.","مسودة داخلية بانتظار المراجعة.",
   "This article is awaiting editorial approval.","هذا المقال بانتظار الاعتماد التحريري.",
   "PROGRAM NEWS","water,quality",null,"PENDING","usr_editor",null],
];
articles.forEach((a, i) => insArt.run(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],a[10],a[11],a[12],a[13],day(-80+i*4),day(-80+i*4)));

// ---- media ----------------------------------------------------------------
db.prepare("DELETE FROM media_assets").run();
const insMedia = db.prepare("INSERT INTO media_assets (id,filename,url,mime,alt_text,size,project_id,article_id,created_at) VALUES (?,?,?,?,?,?,?,?,?)");
const media = [
  ["food-distribution.jpg","https://images.unsplash.com/photo-1593113646773-028c64a8f1b8?w=1200&q=70","image/jpeg","Food parcel distribution in North Gaza",248000,"prj_food_parcels",null],
  ["community-kitchen.jpg","https://images.unsplash.com/photo-1593113598332-cd288d649433?w=1200&q=70","image/jpeg","Community kitchen serving hot meals",312000,"prj_community_kitchens","art_2"],
  ["mobile-clinic.jpg","https://images.unsplash.com/photo-1584515933487-779824d29309?w=1200&q=70","image/jpeg","Mobile clinic consultation",276000,"prj_mobile_clinics","art_3"],
  ["winter-kits.jpg","https://images.unsplash.com/photo-1518398046578-8cca57782e17?w=1200&q=70","image/jpeg","Winter shelter kits ready for distribution",198000,"prj_shelter_kits","art_1"],
  ["water-trucking.jpg","https://images.unsplash.com/photo-1541544741938-0af808871cc0?w=1200&q=70","image/jpeg","Water truck filling a site tank",221000,"prj_water_trucking",null],
  ["classroom.jpg","https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&q=70","image/jpeg","Children in a catch-up education class",187000,"prj_catchup","art_5"],
];
media.forEach((m, i) => insMedia.run(id("med",i+1), m[0], m[1], m[2], m[3], m[4], m[5], m[6], day(-50+i*5)));

// ---- inquiries / volunteers ----------------------------------------------
db.prepare("DELETE FROM inquiries").run();
const insInq = db.prepare("INSERT INTO inquiries (id,type,name,email,subject,message,status,created_at) VALUES (?,?,?,?,?,?,?,?)");
const inquiries = [
  ["PARTNERSHIP","Elena Rasmussen","elena@nordicaid.example.org","Institutional co-funding discussion","We would like to explore a co-funding arrangement for the WASH program. Could we schedule a call?","NEW",day(-3)],
  ["GENERAL","Mohammed Salem","m.salem@example.org","Zakat eligibility","Could you confirm whether donations are eligible for zakat and how they are allocated?","IN_PROGRESS",day(-8)],
  ["MEDIA","Claire Dubois","c.dubois@example.org","Interview request","Requesting an interview with your field coordinator for a feature on community kitchens.","NEW",day(-5)],
  ["VOLUNTEER","Dr. Hana Qasem","hana.qasem@example.org","Medical volunteering","I am a paediatrician interested in volunteering with the mobile clinics.","RESOLVED",day(-20)],
];
inquiries.forEach((q, i) => insInq.run(id("inq",i+1), q[0], q[1], q[2], q[3], q[4], q[5], q[6]));

db.prepare("DELETE FROM volunteers").run();
const insVol = db.prepare("INSERT INTO volunteers (id,name,email,phone,interests,skills,status,created_at) VALUES (?,?,?,?,?,?,?,?)");
const volunteers = [
  ["Dr. Hana Qasem","hana.qasem@example.org","+970599123456","Medical","Paediatric medicine, 12 years experience","APPROVED",day(-20)],
  ["Lina Haddad","lina.haddad@example.org","+970599234567","Translation & communications","Arabic/English legal translation","APPROVED",day(-15)],
  ["Omar Farouk","omar.farouk@example.org","+970599345678","Logistics","Warehouse management, fleet coordination","PENDING",day(-6)],
  ["Nour Shehadeh","nour.s@example.org","+970599456789","Education","Primary teaching, curriculum design","PENDING",day(-2)],
  ["Tareq Mansour","tareq.mansour@example.org","+970599567890","Engineering","Water infrastructure, civil engineering","PENDING",day(-1)],
];
volunteers.forEach((v, i) => insVol.run(id("vol",i+1), v[0], v[1], v[2], v[3], v[4], v[5], v[6]));

// ---- audit ----------------------------------------------------------------
db.prepare("DELETE FROM audit_logs").run();
const insAudit = db.prepare("INSERT INTO audit_logs (id,user_id,user_email,action,entity,entity_id,details,ip,created_at) VALUES (?,?,?,?,?,?,?,?,?)");
const audits = [
  ["usr_admin","admin@emdad.org","article.published","article","art_1",'{"title":"Winter appeal reaches 1,200 households"}',day(-6)],
  ["usr_finance","finance@emdad.org","project.spend.verified","project","prj_food_parcels",'{"amount":201000}',day(-7)],
  ["usr_projects","projects@emdad.org","project.updated","project","prj_mobile_clinics",'{"field":"progress","to":62}',day(-9)],
  ["usr_admin","admin@emdad.org","user.created","user","usr_media",'{"role":"MEDIA_MANAGER"}',day(-12)],
  ["usr_finance","finance@emdad.org","donation.succeeded","donation","don_seed1",'{"amount":26000,"currency":"USD"}',day(-13)],
  ["usr_admin","admin@emdad.org","article.approved","article","art_2",null,day(-14)],
];
audits.forEach((a, i) => insAudit.run(id("aud",i+1), a[0], a[1], a[2], a[3], a[4], a[5], "127.0.0.1", a[6]));

console.log("Seed complete.");
console.log("Admin login: admin@emdad.org / Admin123!");
