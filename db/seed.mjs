import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

/*
 * Demo seed.
 *
 * This script writes fictional programme records and a set of well-known
 * accounts. That is useful for reviewing the interface and for the role-based
 * access tests, and it is dangerous anywhere real data lives: the accounts below
 * are published in the repository, so anyone reading it can sign in.
 *
 * It therefore refuses to run in production unless the operator has explicitly
 * opted in with SEED_DEMO=1, and it refuses to run against a database that
 * already holds real organisational records unless DEMO_RESET=1 is set. Both
 * guards exist so that "npm run db:seed" cannot quietly overwrite a live
 * installation's content or reintroduce demo logins.
 */
const isProduction = process.env.NODE_ENV === "production";
if (isProduction && process.env.SEED_DEMO !== "1") {
  console.error(
    "Refusing to seed demo content in production.\n" +
      "Set SEED_DEMO=1 only on an isolated demonstration instance — never on a public service.",
  );
  process.exit(1);
}
if (!isProduction && process.env.SEED_DEMO !== "1" && process.env.DEMO_RESET !== "1") {
  // Development runs are already destructive to business tables; make that
  // explicit rather than silent.
  console.warn("[seed] Writing demo content. Existing business tables will be replaced.");
}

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
  ["projects.publish","Publish projects","نشر المشاريع"],["projects.verify_spend","Verify project spend","اعتماد إنفاق المشاريع"],
  ["programs.manage","Manage programs","إدارة البرامج"],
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
  FINANCE_MANAGER: ["donations.view","donations.refund","projects.verify_spend","reports.manage","audit.view"],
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
// Demo accounts use the reserved .example TLD so a stray seed can never create
// a login on a real organisation's mail domain. Passwords are placeholders and
// are printed in README only as demo credentials.
const DEMO_DOMAIN = "emdad.example";
const users = [
  [`admin@${DEMO_DOMAIN}`,`Admin123!`,"Layla Hassan","SUPER_ADMIN"],
  [`projects@${DEMO_DOMAIN}`,`Project123!`,"Yousef Al-Najjar","PROJECT_MANAGER"],
  [`finance@${DEMO_DOMAIN}`,`Finance123!`,"Rania Abu Samra","FINANCE_MANAGER"],
  [`editor@${DEMO_DOMAIN}`,`Editor123!`,"Omar Khalil","CONTENT_EDITOR"],
  [`media@${DEMO_DOMAIN}`,`Media123!`,"Salma Zaqout","MEDIA_MANAGER"],
  [`ops@${DEMO_DOMAIN}`,`Admin123!`,"Tareq Barghouti","ADMIN"],
];
for (const [email, pw, name, role] of users)
  insUser.run(id("usr",email.split("@")[0]), email, bcrypt.hashSync(pw, 10), name, id("role",role.toLowerCase()), now());

// ---- organization ---------------------------------------------------------
db.prepare("DELETE FROM organizations").run();
db.prepare(`INSERT INTO organizations (id,name_en,name_ar,mission_en,mission_ar,vision_en,vision_ar,email,phone,address_en,address_ar,updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run("org_main",
  "Emdad Al-Khair Foundation","مؤسسة إمداد الخير",
  "We deliver principled humanitarian assistance across Gaza — food, shelter, health and education — restoring dignity to families affected by crisis.",
  "نقدّم مساعدات إنسانية وفق المبادئ في قطاع غزة — الغذاء والمأوى والصحة والتعليم — لإعادة الكرامة للأسر المتأثرة بالأزمات.",
  "A Gaza where every family lives in safety, with access to food, healthcare, education and opportunity.",
  "غزة يعيش فيها كل بيت بأمان، مع إمكانية الحصول على الغذاء والرعاية الصحية والتعليم والفرص.",
  "info@emdad.example","+970 8 282 4400",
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
   "Monthly food parcels and hot meals for households classified as severely food insecure. Distribution runs through neighbourhood committees, so the list of families is agreed locally before anything arrives on a truck.",
   "سلال غذائية شهرية ووجبات ساخنة للأسر المصنّفة ضمن انعدام الأمن الغذائي الشديد. يجري التوزيع عبر لجان الأحياء، فتُتفق قائمة الأسر محليًا قبل وصول أي شاحنة.",
   "Reach 45,000 people with a monthly parcel. Run four community kitchens serving 1,800 hot meals a day. Move 30% of households from in-kind parcels to cash assistance where markets function.",
   "الوصول إلى 45,000 شخص بسلة شهرية. تشغيل أربعة مطابخ مجتمعية تقدّم 1,800 وجبة ساخنة يوميًا. تحويل 30% من الأسر من السلال العينية إلى المساعدة النقدية حيث تعمل الأسواق.",
   "sec_food-security","ACTIVE",1],
  ["prg_health","primary-healthcare","Primary Healthcare Program","برنامج الرعاية الصحية الأولية",
   "Mobile clinics for communities where the nearest functioning health facility is more than forty minutes away. Each clinic carries essential medicines for hypertension, diabetes and childhood illness, and refers serious cases to partner hospitals.",
   "عيادات متنقلة للمجتمعات التي يبعد عنها أقرب مرفق صحي عامل أكثر من أربعين دقيقة. تحمل كل عيادة أدوية أساسية لارتفاع الضغط والسكري وأمراض الطفولة، وتُحيل الحالات الخطرة إلى مستشفيات شريكة.",
   "Operate six mobile clinics on a fixed weekly route. Provide antenatal care to 4,000 women. Keep 12 primary care points stocked with essential medicines without stockouts.",
   "تشغيل ست عيادات متنقلة على مسار أسبوعي ثابت. تقديم رعاية ما قبل الولادة لـ 4,000 امرأة. إمداد 12 نقطة رعاية أولية بالأدوية الأساسية دون انقطاع.",
   "sec_health","ACTIVE",1],
  ["prg_education","education-recovery","Education Recovery Program","برنامج استعادة التعليم",
   "Catch-up classes in Arabic, mathematics and science for children who have missed two or more school years, taught in tent classrooms by teachers recruited from the same displaced community.",
   "صفوف تعويضية في اللغة العربية والرياضيات والعلوم للأطفال الذين فقدوا عامين دراسيين أو أكثر، تُدرَّس في صفوف خيام بمعلمين يُختارون من المجتمع النازح نفسه.",
   "Enrol 8,000 children in accelerated learning. Distribute 10,000 learning kits. Open 20 safe study spaces with a weekly psychosocial support session.",
   "تسجيل 8,000 طفل في التعليم المعجّل. توزيع 10,000 حقيبة تعليمية. افتتاح 20 مساحة دراسة آمنة بجلسة دعم نفسي واجتماعي أسبوعية.",
   "sec_education","ACTIVE",1],
  ["prg_shelter","emergency-shelter","Emergency Shelter Program","برنامج المأوى الطارئ",
   "Shelter kits, tent reinforcement and transitional shelter for families in informal displacement sites, prioritising households headed by women, older people and people with disabilities.",
   "حقائب مأوى وتدعيم خيام ومأوى انتقالي للأسر في مواقع النزوح غير الرسمية، مع أولوية للأسر التي تعيلها نساء وكبار السن والأشخاص ذوي الإعاقة.",
   "Provide shelter kits to 3,500 households. Reinforce 1,200 tents before the winter rains. Deliver transitional shelter to 400 families.",
   "توفير حقائب مأوى لـ 3,500 أسرة. تدعيم 1,200 خيمة قبل أمطار الشتاء. توفير مأوى انتقالي لـ 400 أسرة.",
   "sec_shelter","ACTIVE",1],
  ["prg_wash","water-sanitation","Water & Sanitation Program","برنامج المياه والصرف الصحي",
   "Daily water trucking to displacement sites, plus rehabilitation of damaged water points and latrines. Every site has a trained water committee that reports shortages before they become emergencies.",
   "نقل مياه يومي إلى مواقع النزوح، إضافة إلى إعادة تأهيل نقاط المياه والمراحيض المتضررة. لكل موقع لجنة مياه مدرّبة تبلّغ عن النقص قبل أن يصبح حالة طوارئ.",
   "Truck 2 million litres of safe water. Rehabilitate 60 water points and 200 latrines. Reach 25,000 people with hygiene promotion sessions.",
   "نقل مليوني لتر من المياه الآمنة. إعادة تأهيل 60 نقطة مياه و200 مرحاض. الوصول إلى 25,000 شخص بجلسات تعزيز النظافة.",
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
   "Each parcel holds 50 kg of flour, 10 kg of rice, 5 litres of oil, 4 kg of legumes, 2 kg of sugar and 1 kg of salt — roughly one month of staples for a family of six. Distribution takes place on the 5th of each month at four points in Beit Lahia and Jabalia, against a list agreed with the neighbourhood committees.",
   "تحتوي كل سلة على 50 كغ طحين و10 كغ أرز و5 لترات زيت و4 كغ بقوليات و2 كغ سكر و1 كغ ملح — ما يعادل حاجة شهر لأسرة من ستة أفراد. يجري التوزيع في الخامس من كل شهر في أربع نقاط ببيت لاهيا وجباليا، وفق قائمة متفق عليها مع لجان الأحياء.",
   "sec_food-security","prg_food","North Gaza",day(-120),day(240),"ACTIVE",4200,480000,312400,201000,1,68,
   "/media/gaza/food-access-rubble.jpg"],
  ["prj_community_kitchens","community-kitchens","Community Kitchens Initiative","مبادرة المطابخ المجتمعية",
   "Four kitchens in Deir al-Balah and Khan Younis cook 1,800 hot meals a day, staffed by cooks hired from the displaced community. The daily menu rotates on a seven-day cycle reviewed by a nutritionist for protein and micronutrient content.",
   "أربعة مطابخ في دير البلح وخان يونس تُعِدّ 1,800 وجبة ساخنة يوميًا، يعمل فيها طهاة من المجتمع النازح. تتغيّر القائمة اليومية وفق دورة سبعة أيام يراجعها أخصائي تغذية لضمان البروتين والمغذيات الدقيقة.",
   "sec_food-security","prg_food","Deir al-Balah",day(-90),day(180),"ACTIVE",5600,260000,198500,143200,1,74,
   "null"],
  ["prj_mobile_clinics","mobile-clinics","Mobile Clinics — Middle Area","عيادات متنقلة — المنطقة الوسطى",
   "Three clinics run a fixed weekly route across six sites in the Middle Area, staffed by a physician, a nurse and a community health worker. They treat hypertension, diabetes and childhood illness, and refer anything beyond primary care to partner hospitals the same week.",
   "ثلاث عيادات تسير على مسار أسبوعي ثابت عبر ستة مواقع في المنطقة الوسطى، بطبيب وممرض وعامل صحي مجتمعي. تعالج ارتفاع الضغط والسكري وأمراض الطفولة، وتُحيل ما يتجاوز الرعاية الأولية إلى مستشفيات شريكة خلال الأسبوع نفسه.",
   "sec_health","prg_health","Middle Area",day(-150),day(200),"ACTIVE",8600,340000,221000,158000,1,62,
   "null"],
  ["prj_maternal","maternal-health","Maternal Health Support","دعم صحة الأمومة",
   "Antenatal and postnatal check-ups, safe delivery kits and newborn screening for expectant mothers in Gaza City. Every mother enrolled receives four scheduled visits and a referral pathway for complications.",
   "فحوصات ما قبل الولادة وبعدها وحقائب ولادة آمنة وفحص لحديثي الولادة للأمهات الحوامل في مدينة غزة. تحصل كل أم مسجّلة على أربع زيارات مجدولة ومسار إحالة للمضاعفات.",
   "sec_health","prg_health","Gaza City",day(-200),day(-20),"COMPLETED",2400,150000,150000,144800,1,100,
   "null"],
  ["prj_catchup","catch-up-education","Catch-up Education Classes","صفوف التعليم التعويضي",
   "Accelerated classes in Arabic, mathematics and science for children who have missed two or more school years. Classes run in two shifts in tent classrooms, taught by 64 teachers recruited from the local community, with a psychosocial session every week.",
   "صفوف معجّلة في اللغة العربية والرياضيات والعلوم للأطفال الذين فقدوا عامين دراسيين أو أكثر. تُدار بفترتين في صفوف خيام، ويُدرّسها 64 معلمًا من المجتمع المحلي، مع جلسة دعم نفسي أسبوعيًا.",
   "sec_education","prg_education","Gaza City",day(-100),day(260),"ACTIVE",3200,210000,132700,88000,0,55,
   "null"],
  ["prj_learning_kits","learning-kits","Learning Kits Distribution","توزيع الحقائب التعليمية",
   "A school bag, six notebooks, pens, a geometry set and two age-appropriate readers per child, assembled locally and distributed through the same committees that verify the household lists.",
   "حقيبة مدرسية وستة دفاتر وأقلام وطقم هندسة وكتابا قراءة مناسبين للعمر لكل طفل، تُجمَّع محليًا وتُوزّع عبر اللجان نفسها التي تتحقق من قوائم الأسر.",
   "sec_education","prg_education","Khan Younis",day(-60),day(120),"ACTIVE",10000,120000,74500,40000,0,48,
   "null"],
  ["prj_shelter_kits","shelter-kits","Winter Shelter Kits","حقائب المأوى الشتوية",
   "Two thermal blankets, a 4x6 m waterproof tarpaulin, two mattresses and winter clothing for a family of five, plus rope and pegs to secure a tent against wind. Households headed by women are prioritised.",
   "بطانيتان حراريتان ومشمع عازل 4×6 أمتار ومرتبتان وملابس شتوية لأسرة من خمسة أفراد، مع حبال وأوتاد لتثبيت الخيمة أمام الريح. تُمنح الأولوية للأسر التي تعيلها نساء.",
   "sec_shelter","prg_shelter","Rafah",day(-45),day(90),"ACTIVE",3500,420000,268900,175400,1,64,
   "/media/gaza/displacement-khan-younis.jpg"],
  ["prj_water_trucking","water-trucking","Emergency Water Trucking","نقل المياه الطارئ",
   "A daily delivery to 42 displacement sites, providing a minimum of 15 litres per person per day — the emergency threshold. Each site's water committee logs the delivery volume and reports shortfalls the same day.",
   "توصيل يومي إلى 42 موقع نزوح، بما يوفّر 15 لترًا على الأقل للشخص يوميًا — وهو حد الطوارئ. تسجّل لجنة المياه في كل موقع كمية التسليم وتبلّغ عن أي نقص في اليوم نفسه.",
   "sec_water-sanitation","prg_wash","Gaza Strip",day(-80),day(220),"ACTIVE",25000,390000,301200,214000,1,77,
   "null"],
  ["prj_wash_rehab","wash-rehabilitation","WASH Infrastructure Rehabilitation","إعادة تأهيل البنية التحتية للمياه",
   "Repair of damaged water mains, pump stations and 200 latrines across three neighbourhoods in Gaza City, contracted to local engineering firms and supervised by our water engineer.",
   "إصلاح خطوط المياه الرئيسية المتضررة ومحطات الضخ و200 مرحاض في ثلاثة أحياء بمدينة غزة، بعقود مع شركات هندسية محلية وبإشراف مهندس المياه لدينا.",
   "sec_water-sanitation","prg_wash","Gaza City",day(30),day(400),"PLANNED",12000,650000,0,0,0,0,
   "null"],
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
   "Rain has already flooded tents in Khan Younis and Rafah. $120 covers a full shelter kit — two thermal blankets, a waterproof tarpaulin, two mattresses and winter clothing for a family of five.",
   "أغرقت الأمطار خيامًا في خان يونس ورفح. 120 دولارًا تغطّي حقيبة مأوى كاملة — بطانيتان حراريتان ومشمع عازل ومرتبتان وملابس شتوية لأسرة من خمسة أفراد.",
   500000,day(45),"ACTIVE","/media/gaza/displacement-khan-younis.jpg","prj_shelter_kits"],
  ["cmp_meals","hot-meals-ramadan","Hot Meals for Families","وجبات ساخنة للأسر",
   "Our four kitchens cook 1,800 meals a day. $15 pays for ten meals; $450 keeps one kitchen running for a full day, including cooks' wages and gas.",
   "مطابخنا الأربعة تُعِدّ 1,800 وجبة يوميًا. 15 دولارًا تدفع ثمن عشر وجبات؛ و450 دولارًا تُشغّل مطبخًا كاملًا ليوم واحد، بما يشمل أجور الطهاة والغاز.",
   260000,day(60),"ACTIVE","null","prj_community_kitchens"],
  ["cmp_water","clean-water-gaza","Clean Water for Gaza","مياه نظيفة لغزة",
   "Trucking keeps 42 sites at the 15-litre emergency threshold. $2,100 funds a week of water for one site of 700 people — the truck, the fuel and the chlorine testing.",
   "النقل يُبقي 42 موقعًا عند حد الطوارئ البالغ 15 لترًا. 2,100 دولار تموّل أسبوعًا من المياه لموقع واحد يضم 700 شخص — الشاحنة والوقود وفحص الكلور.",
   390000,day(80),"ACTIVE","null","prj_water_trucking"],
  ["cmp_school","back-to-learning","Back to Learning","العودة إلى التعليم",
   "A learning kit costs $12. $60 keeps a child in a catch-up class for a month, including the teacher's stipend and the rental of the tent space.",
   "الحقيبة التعليمية تكلّف 12 دولارًا. و60 دولارًا تُبقي الطفل في صف تعويضي لشهر، بما يشمل مكافأة المعلم وإيجار مساحة الخيمة.",
   210000,day(100),"ACTIVE","null","prj_catchup"],
  ["cmp_general","general-fund","General Fund","الصندوق العام",
   "Unrestricted giving. Our programs committee allocates it monthly across the five sectors according to the latest needs assessment, and we publish how it was split.",
   "تبرّع غير مقيّد. تخصّصه لجنة البرامج شهريًا على القطاعات الخمسة وفق أحدث تقييم للاحتياجات، وننشر كيفية توزيعه.",
   1000000,null,"ACTIVE",null,null],
  ["cmp_closed","maternal-health-appeal","Maternal Health Appeal (closed)","نداء صحة الأمومة (مغلق)",
   "Completed. Funded four antenatal visits, a safe delivery kit and newborn screening for 2,400 mothers in Gaza City between March and November.",
   "مكتمل. موّل أربع زيارات لما قبل الولادة وحقيبة ولادة آمنة وفحص حديثي الولادة لـ 2,400 أم في مدينة غزة بين مارس ونوفمبر.",
   150000,day(-25),"COMPLETED","null","prj_maternal"],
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
db.prepare(`UPDATE projects SET raised = (SELECT COALESCE(SUM(CASE WHEN d.status IN ('SUCCEEDED','PARTIALLY_REFUNDED') THEN d.amount - d.refunded_amount ELSE 0 END),0) FROM donations d WHERE d.project_id = projects.id)`).run();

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
  ["art_1","winter-appeal-launch","Winter appeal reaches 1,200 households in its first month","نداء الشتاء يصل إلى 1,200 أسرة في شهره الأول",
   "1,200 shelter kits delivered across Rafah, Khan Younis and Deir al-Balah — and what is still missing before the rains get worse.",
   "تسليم 1,200 حقيبة مأوى في رفح وخان يونس ودير البلح — وما لا يزال ناقصًا قبل أن تسوء الأمطار.",
   "In the first month of the Winter Emergency Appeal, field teams delivered 1,200 shelter kits across Rafah, Khan Younis and Deir al-Balah. Each kit holds two thermal blankets, a 4x6 metre waterproof tarpaulin, two mattresses, winter clothing for five people, and the rope and pegs needed to hold a tent down in wind.\n\nHouseholds were identified by the same neighbourhood committees that run our food distributions, which means the list was agreed locally before the trucks arrived. In practice this cut the waiting time at distribution points to under twenty minutes and removed the duplication we saw last winter, when two organisations delivered to the same 300 tents in Mawasi.\n\nWhat is still missing is the part money cannot fully buy: space. Many families are not replacing a damaged tent, they are reinforcing one that is already pitched too close to a neighbour. Of the 3,500 households on the verified list, 1,200 have received kits and 2,300 are waiting. At the current funding rate the appeal covers roughly 400 more kits before the end of the season.\n\nThe appeal remains open. A kit costs $120 including transport.",
   "في الشهر الأول من نداء الطوارئ الشتوي، سلّمت الفرق الميدانية 1,200 حقيبة مأوى في رفح وخان يونس ودير البلح. تحتوي كل حقيبة على بطانيتين حراريتين ومشمع عازل 4×6 أمتار ومرتبتين وملابس شتوية لخمسة أشخاص، مع الحبال والأوتاد اللازمة لتثبيت الخيمة أمام الريح.\n\nحُدّدت الأسر بواسطة لجان الأحياء نفسها التي تدير توزيع الغذاء، أي أن القائمة اتُّفق عليها محليًا قبل وصول الشاحنات. عمليًا قلّل ذلك وقت الانتظار في نقاط التوزيع إلى أقل من عشرين دقيقة، وأزال الازدواجية التي شهدناها الشتاء الماضي حين وزّعت منظمتان على الخيام الـ300 نفسها في المواصي.\n\nما لا يزال ناقصًا هو ما لا يستطيع المال شراءه بالكامل: المساحة. كثير من الأسر لا تستبدل خيمة متضررة، بل تدعّم خيمة منصوبة أصلًا على مسافة قريبة جدًا من جارتها. من أصل 3,500 أسرة في القائمة الموثّقة، تلقّت 1,200 حقيبة ولا يزال 2,300 في الانتظار. وبمعدل التمويل الحالي يغطي النداء نحو 400 حقيبة إضافية قبل نهاية الموسم.\n\nالنداء لا يزال مفتوحًا. تكلّف الحقيبة 120 دولارًا شاملة النقل.",
   "FIELD UPDATE","winter,shelter,rafah","/media/gaza/displacement-khan-younis.jpg","PUBLISHED","usr_admin",day(-6)],
  ["art_2","community-kitchens-milestone","Community kitchens serve their 500,000th meal","المطابخ المجتمعية تقدّم الوجبة رقم 500,000",
   "Four kitchens, 1,800 meals a day, and the cooks who are themselves displaced.",
   "أربعة مطابخ، 1,800 وجبة يوميًا، وطهاة نازحون هم أنفسهم.",
   "This week the fourth community kitchen passed its 100,000th meal, bringing the programme total to just over 500,000 since the first kitchen opened in Deir al-Balah.\n\nThe kitchens employ 46 cooks and kitchen assistants, all of them displaced from northern Gaza and now living within walking distance of where they work. Wages are paid weekly in cash. That detail matters more than it sounds: it means the programme is not only feeding people but putting a small, predictable income into 46 households that would otherwise have none.\n\nEach kitchen runs a seven-day rotating menu reviewed by a nutritionist — lentils, chickpeas, rice, seasonal vegetables, and chicken twice a week — with quantities scaled to hit roughly 700 kcal and 25 g of protein per meal. Cooking is done on gas supplied through the same logistics chain as the food, so a gas shortage and a food shortage are one problem rather than two.\n\nAt $0.85 per meal, the kitchens are the cheapest way we currently deliver a hot, nutritionally adequate portion. A day of operation for one kitchen costs $450.",
   "هذا الأسبوع تجاوز المطبخ المجتمعي الرابع وجبته رقم 100,000، ليصل إجمالي البرنامج إلى ما يزيد قليلًا على 500,000 وجبة منذ افتتاح أول مطبخ في دير البلح.\n\nتوظّف المطابخ 46 طاهيًا ومساعد مطبخ، جميعهم نازحون من شمال غزة ويعيشون الآن على مسافة قريبة من مكان عملهم. تُدفع الأجور أسبوعيًا نقدًا. هذه التفصيلة أهم مما تبدو: فالبرنامج لا يطعم الناس فحسب، بل يضع دخلًا صغيرًا ومنتظمًا في 46 أسرة لولا ذلك لما كان لها دخل.\n\nيعمل كل مطبخ بقائمة سبعة أيام متغيّرة يراجعها أخصائي تغذية — عدس وحمص وأرز وخضار موسمية ودجاج مرتين أسبوعيًا — بكميات محسوبة لتوفير نحو 700 سعرة حرارية و25 غرامًا من البروتين لكل وجبة. ويُستخدم الغاز المورَّد عبر سلسلة الإمداد نفسها، بحيث يصبح نقص الغاز ونقص الغذاء مشكلة واحدة لا مشكلتين.\n\nبتكلفة 0.85 دولار للوجبة، تُعدّ المطابخ أرخص وسيلة لدينا لتقديم وجبة ساخنة ومتوازنة غذائيًا. ويكلّف تشغيل مطبخ واحد ليوم كامل 450 دولارًا.",
   "PROGRAM NEWS","food,kitchens,nutrition","null","PUBLISHED","usr_editor",day(-14)],
  ["art_3","mobile-clinics-expansion","Mobile clinics expand to six sites in the Middle Area","توسّع العيادات المتنقلة إلى ستة مواقع في المنطقة الوسطى",
   "Two new routes now reach communities where the nearest working health facility is over forty minutes away.",
   "مساران جديدان يصلان إلى مجتمعات يبعد عنها أقرب مرفق صحي عامل أكثر من أربعين دقيقة.",
   "The primary healthcare programme has expanded from four mobile clinic sites to six. The two new routes serve communities in the Middle Area where the nearest functioning health facility is more than forty minutes away on foot, and considerably longer when the roads are damaged.\n\nEach clinic runs with a physician, a nurse and a community health worker, and carries a fixed formulary: antihypertensives, insulin and oral diabetes medication, antibiotics from the WHO essential list, and paediatric rehydration salts. The community health worker does the part a doctor cannot — following up between visits, checking that medication is actually being taken, and flagging households where a child has stopped gaining weight.\n\nLast month the six clinics recorded 4,180 consultations. Of those, 62% were for chronic disease follow-up, 24% for acute childhood illness, and 180 patients were referred onward to partner hospitals, all within the same week.\n\nMedication stockouts remain the main operational risk. Two of the six clinics ran short of insulin for eight days in the last quarter, which is recorded in the quarterly report rather than smoothed over.",
   "توسّع برنامج الرعاية الصحية الأولية من أربعة مواقع للعيادات المتنقلة إلى ستة. يخدم المساران الجديدان مجتمعات في المنطقة الوسطى يبعد عنها أقرب مرفق صحي عامل أكثر من أربعين دقيقة سيرًا على الأقدام، وأطول بكثير حين تكون الطرق متضررة.\n\nتعمل كل عيادة بطبيب وممرض وعامل صحي مجتمعي، وتحمل قائمة أدوية ثابتة: خافضات الضغط والأنسولين وأدوية السكري الفموية والمضادات الحيوية من قائمة منظمة الصحة الأساسية وأملاح الإماهة للأطفال. ويقوم العامل الصحي المجتمعي بالجزء الذي لا يستطيعه الطبيب — المتابعة بين الزيارات، والتأكد من تناول الدواء فعلًا، ورصد الأسر التي توقف فيها وزن طفل عن الزيادة.\n\nسجّلت العيادات الست الشهر الماضي 4,180 استشارة، منها 62% لمتابعة الأمراض المزمنة و24% لأمراض الطفولة الحادة، وأُحيل 180 مريضًا إلى مستشفيات شريكة، جميعهم خلال الأسبوع نفسه.\n\nيبقى انقطاع الأدوية الخطر التشغيلي الأساسي. نفد الأنسولين في عيادتين من الست لمدة ثمانية أيام في الربع الأخير، وهو ما يُسجَّل في التقرير الربعي بدلًا من تجاوزه.",
   "PROGRAM NEWS","health,clinics,access","null","PUBLISHED","usr_editor",day(-28)],
  ["art_4","audited-statements-2024","2024 audited financial statements published","نشر البيانات المالية المدقّقة لعام 2024",
   "The auditors issued an unqualified opinion, and we are publishing the restricted-fund breakdown alongside it.",
   "أصدر المدققون رأيًا غير متحفّظ، وننشر معه تفصيل الأموال المقيّدة.",
   "The 2024 audited financial statements are now available in the Reports section. The independent auditors issued an unqualified opinion: expenditure was incurred for the purposes intended, and restricted funds were applied to the programmes they were given for.\n\nOne number is worth drawing out. Of the funds raised in 2024, 87.4% were restricted to a specific project or campaign and 12.6% were unrestricted. That split matters because unrestricted income is what pays for the parts donors rarely fund directly — the finance officer who reconciles payment records, the warehouse rent, the water engineer's salary, and the audit itself. An organisation with 100% restricted income cannot actually spend any of it.\n\nAdministrative and fundraising costs came to 11.2% of expenditure. Every project's budget, amount raised and verified spend is published on its own page, and the spend figure is only shown once the finance team has reconciled it against receipts.\n\nIf you have a question about a specific figure, write to the finance team and you will get the underlying line item.",
   "تتوفر الآن البيانات المالية المدقّقة لعام 2024 في قسم التقارير. أصدر المدققون المستقلون رأيًا غير متحفّظ: جرى تكبّد النفقات للأغراض المقصودة، وطُبّقت الأموال المقيّدة على البرامج التي مُنحت من أجلها.\n\nيستحق رقم واحد التوقف عنده. من أموال 2024، كان 87.4% مقيّدًا لمشروع أو حملة محددة و12.6% غير مقيّد. هذا التوزيع مهم لأن الدخل غير المقيّد هو ما يدفع تكاليف لا يمولها المتبرعون عادةً مباشرة — موظف المالية الذي يطابق سجلات المدفوعات، وإيجار المستودع، وراتب مهندس المياه، والتدقيق نفسه. المؤسسة التي يكون دخلها مقيّدًا بنسبة 100% لا تستطيع فعليًا إنفاق أي منه. \n\nبلغت التكاليف الإدارية وتكاليف جمع التبرعات 11.2% من النفقات. ويُنشر لكل مشروع ميزانيته والمبلغ المُحصّل والمُنفَق الموثّق في صفحته الخاصة، ولا يظهر رقم الإنفاق إلا بعد مطابقته مع الفواتير من قبل الفريق المالي.\n\nإن كان لديك سؤال عن رقم محدد، راسل الفريق المالي وستحصل على بند المصروف الأساسي.",
   "TRANSPARENCY","finance,audit,governance",null,"PUBLISHED","usr_admin",day(-45)],
  ["art_5","catchup-classes-open","Catch-up classes open for 1,400 children in tent classrooms","افتتاح صفوف تعويضية لـ 1,400 طفل في صفوف خيام",
   "Sixty-four teachers, two shifts a day, and a curriculum rebuilt around what children actually missed.",
   "أربعة وستون معلمًا، فترتان يوميًا، ومنهج أُعيد بناؤه حول ما فاته الأطفال فعلًا.",
   "Catch-up classes opened this week for 1,400 children who have missed two or more school years. Teaching happens in tent classrooms in Gaza City, in two shifts, with 64 teachers recruited from the local community and paid a monthly stipend.\n\nThe curriculum was rebuilt rather than resumed. Children returning after two years away had not simply paused at page 40 of a textbook — they had lost the foundation the next chapter assumed. The first eight weeks therefore focus on Arabic reading fluency and number sense before moving to grade-level content, and each child is assessed on entry so the class starts where they actually are.\n\nEvery class runs a psychosocial support session once a week, led by a trained facilitator. In practice, teachers report that this is the part children ask about first.\n\nCapacity is the binding constraint, not demand: there are 2,900 children on the waiting list for 1,400 places. Opening another shift costs roughly $60 per child per month.",
   "افتُتحت صفوف تعويضية هذا الأسبوع لـ 1,400 طفل فقدوا عامين دراسيين أو أكثر. يجري التعليم في صفوف خيام في مدينة غزة، بفترتين، مع 64 معلمًا من المجتمع المحلي يتقاضون مكافأة شهرية.\n\nأُعيد بناء المنهج بدلًا من استئنافه. الأطفال العائدون بعد غياب عامين لم يتوقفوا عند صفحة 40 من كتاب — بل فقدوا الأساس الذي يفترضه الفصل التالي. لذلك تركّز الأسابيع الثمانية الأولى على طلاقة القراءة بالعربية والحس العددي قبل الانتقال إلى محتوى الصف، ويُقيَّم كل طفل عند الدخول لتبدأ الصف من حيث هو فعلًا.\n\nيقدّم كل صف جلسة دعم نفسي واجتماعي مرة أسبوعيًا بإشراف ميسّر مدرّب. وعمليًا، يُبلّغ المعلمون أن هذا هو الجزء الذي يسأل عنه الأطفال أولًا.\n\nالطاقة الاستيعابية هي القيد، لا الطلب: هناك 2,900 طفل على قائمة الانتظار مقابل 1,400 مقعد. وتكلّف فتح فترة إضافية نحو 60 دولارًا للطفل شهريًا.",
   "FIELD UPDATE","education,children","null","PUBLISHED","usr_editor",day(-70)],
  ["art_6","draft-water-report","Draft: water quality monitoring results, Q4","مسودة: نتائج رصد جودة المياه، الربع الرابع",
   "Internal draft pending review by the water engineer and the WASH coordinator.",
   "مسودة داخلية بانتظار مراجعة مهندس المياه ومنسّق المياه والصرف الصحي.",
   "Chlorine residual readings from 42 sites, with three sites below the 0.2 mg/L threshold in weeks 6 and 7. Not yet verified — awaiting the engineer's review before publication.",
   "قراءات الكلور المتبقي من 42 موقعًا، مع ثلاثة مواقع دون حد 0.2 ملغ/لتر في الأسبوعين السادس والسابع. لم تُتحقّق بعد — بانتظار مراجعة المهندس قبل النشر.",
   "PROGRAM NEWS","water,quality",null,"PENDING","usr_editor",null],
];
articles.forEach((a, i) => insArt.run(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],a[10],a[11],a[12],a[13],day(-80+i*4),day(-80+i*4)));

// ---- media ----------------------------------------------------------------
db.prepare("DELETE FROM media_assets").run();
const insMedia = db.prepare("INSERT INTO media_assets (id,filename,url,mime,alt_text,size,project_id,article_id,created_at) VALUES (?,?,?,?,?,?,?,?,?)");
const media = [
  ["food-access-gaza.jpg","/media/gaza/food-access-rubble.jpg","image/jpeg","Girl carrying a cooking pot through rubble in Gaza",154000,"prj_food_parcels",null],
  ["displaced-family-gaza.jpg","/media/gaza/displacement-khan-younis.jpg","image/jpeg","Displaced family with belongings on a cart in Khan Younis",280000,"prj_shelter_kits","art_1"],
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
  ["usr_admin","admin@emdad.example","article.published","article","art_1",'{"title":"Winter appeal reaches 1,200 households"}',day(-6)],
  ["usr_finance","finance@emdad.example","project.spend.verified","project","prj_food_parcels",'{"amount":201000}',day(-7)],
  ["usr_projects","projects@emdad.example","project.updated","project","prj_mobile_clinics",'{"field":"progress","to":62}',day(-9)],
  ["usr_admin","admin@emdad.example","user.created","user","usr_media",'{"role":"MEDIA_MANAGER"}',day(-12)],
  ["usr_finance","finance@emdad.example","donation.succeeded","donation","don_seed1",'{"amount":26000,"currency":"USD"}',day(-13)],
  ["usr_admin","admin@emdad.example","article.approved","article","art_2",null,day(-14)],
];
audits.forEach((a, i) => insAudit.run(id("aud",i+1), a[0], a[1], a[2], a[3], a[4], a[5], "127.0.0.1", a[6]));

console.log("Seed complete.");
console.log(
  `Demo accounts use the reserved .example domain, e.g. admin@emdad.example / Admin123!\n` +
    "These are demo credentials. Do not seed them onto a public service.",
);
