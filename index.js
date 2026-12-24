'use strict';

const makeWASocket = require('@whiskeysockets/baileys').default;
const {
    useMultiFileAuthState,
    makeCacheableSignalKeyStore,
    DisconnectReason,
    fetchLatestBaileysVersion,
    delay
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const path = require('path');

// ====== الحسابات الخمسة (تم حذف 01559195365) ======
const ACCOUNTS = [
    { id: 'acc1', name: 'الأساسي - مصري', phone: '201207309047' },
    { id: 'acc2', name: 'احتياطي 1 - لاوس', phone: '8562052709624' },
    { id: 'acc3', name: 'احتياطي 2 - لاوس', phone: '8562056463689' },
    { id: 'acc4', name: 'احتياطي 3 - لاوس', phone: '8562052243772' },
    { id: 'acc5', name: 'bot - أردني', phone: '962777333087' }
];

const CONFIG = {
    delayMinSec: 35,
    delayMaxSec: 80,
    composingMinSec: 2,
    composingMaxSec: 5,
    limitPerAccount: 75,
    useMessageVariants: true
};

// ====== نصوص الرسالة (5 نسخ متقاربة لمنع التكرار الحرفي) ======
const MESSAGE_VARIANTS = [
    "📢 دعوة لطلاب الصف الثاني الثانوي الأزهري\n\nالسلام عليكم ورحمة الله وبركاته 🌹\n\nإلى زملائنا طلاب الصف الثاني الثانوي الأزهري، ندعوكم للانضمام إلى جروبنا التعليمي المخصص لطلاب الصف الثاني الثانوي الأزهري.\n\n🎓 جروب تانية ثانوي أزهر\n\nهدفنا إننا نجمع زملاءنا في مكان واحد لتبادل:\n📚 الملخصات والمذكرات التعليمية.\n📝 المراجعات والمعلومات الدراسية.\n💡 المناقشات وتبادل الفوائد.\n🤝 التعاون ومساعدة بعضنا في رحلتنا الدراسية.\n\nنسعى لتكوين مجتمع طلابي مميز، قائم على التعاون والاحترام والاستفادة.\n\n🔗 رابط الانضمام للجروب:\nhttps://chat.whatsapp.com/Di77Y4bbdyiByvQmUvIYeg?s=cl&p=a&iam=2\n\n✨ وجودك معانا إضافة لينا، ونتمنى لك دوام التوفيق والنجاح.\n\nإدارة الجروب 🌹",

    "📢 دعوة لطلاب الصف الثاني الثانوي الأزهري\n\nالسلام عليكم ورحمة الله وبركاته 🌷\n\nإلى زملائنا طلاب الصف الثاني الثانوي الأزهري، ندعوكم للانضمام إلى جروبنا التعليمي المخصص لطلاب الصف الثاني الثانوي الأزهري.\n\n🎓 جروب تانية ثانوي أزهر\n\nهدفنا إننا نجمع زملاءنا في مكان واحد لتبادل:\n📚 الملخصات والمذكرات التعليمية\n📝 المراجعات والمعلومات الدراسية\n💡 المناقشات وتبادل الفوائد\n🤝 التعاون ومساعدة بعضنا في رحلتنا الدراسية\n\nنسعى لتكوين مجتمع طلابي مميز، قائم على التعاون والاحترام والاستفادة.\n\n🔗 رابط الانضمام للجروب:\nhttps://chat.whatsapp.com/Di77Y4bbdyiByvQmUvIYeg?s=cl&p=a&iam=2\n\n✨ وجودك معانا إضافة لينا، ونتمنى لك دوام التوفيق والنجاح.\n\nإدارة الجروب 🌹",

    "📢 دعوة لطلاب الصف الثاني الثانوي الأزهري\n\nالسلام عليكم ورحمة الله وبركاته 🌸\n\nإلى زملائنا طلاب الصف الثاني الثانوي الأزهري، ندعوكم للانضمام إلى جروبنا التعليمي المخصص لطلاب الصف الثاني الثانوي الأزهري.\n\n🎓 جروب تانية ثانوي أزهر\n\nهدفنا إننا نجمع زملاءنا في مكان واحد لتبادل:\n📚 الملخصات والمذكرات التعليمية.\n📝 المراجعات والمعلومات الدراسية.\n💡 المناقشات وتبادل الفوائد.\n🤝 التعاون ومساعدة بعضنا في رحلتنا الدراسية.\n\nنسعى لتكوين مجتمع طلابي مميز، قائم على التعاون والاحترام والاستفادة.\n\n🔗 رابط الانضمام للجروب:\nhttps://chat.whatsapp.com/Di77Y4bbdyiByvQmUvIYeg?s=cl&p=a&iam=2\n\n✨ وجودك معانا إضافة لينا، ونتمنى لك دوام التوفيق والنجاح.\n\nإدارة الجروب 🌹",

    "📢 دعوة لطلاب الصف الثاني الثانوي الأزهري\n\nالسلام عليكم ورحمة الله وبركاته 🌹\n\nإلى زملائنا طلاب الصف الثاني الثانوي الأزهري، ندعوكم للانضمام إلى جروبنا التعليمي المخصص لطلاب الصف الثاني الثانوي الأزهري.\n\n🎓 جروب تانية ثانوي أزهر\n\nهدفنا إننا نجمع زملاءنا في مكان واحد لتبادل:\n📚 الملخصات والمذكرات التعليمية.\n📝 المراجعات والمعلومات الدراسية.\n💡 المناقشات وتبادل الفوائد.\n🤝 التعاون ومساعدة بعضنا في رحلتنا الدراسية.\n\nنسعى لتكوين مجتمع طلابي مميز، قائم على التعاون والاحترام والاستفادة.\n\n🔗 رابط الانضمام للجروب:\nhttps://chat.whatsapp.com/Di77Y4bbdyiByvQmUvIYeg?s=cl&p=a&iam=2\n\n✨ وجودك معانا إضافة لينا، ونتمنى لك دوام التوفيق والنجاح.\n\nإدارة الجروب 🌷",

    "📢 دعوة لطلاب الصف الثاني الثانوي الأزهري\n\nالسلام عليكم ورحمة الله وبركاته 🌹\n\nإلى زملائنا طلاب الصف الثاني الثانوي الأزهري، ندعوكم للانضمام إلى جروبنا التعليمي المخصص لطلاب الصف الثاني الثانوي الأزهري.\n\n🎓 جروب تانية ثانوي أزهر\n\nهدفنا إننا نجمع زملاءنا في مكان واحد لتبادل:\n📚 الملخصات والمذكرات التعليمية.\n📝 المراجعات والمعلومات الدراسية.\n💡 المناقشات وتبادل الفوائد.\n🤝 التعاون ومساعدة بعضنا في رحلتنا الدراسية.\n\nنسعى لتكوين مجتمع طلابي مميز، قائم على التعاون والاحترام والاستفادة.\n\n🔗 رابط الانضمام للجروب:\nhttps://chat.whatsapp.com/Di77Y4bbdyiByvQmUvIYeg?s=cl&p=a&iam=2\n\n✨ وجودك معانا إضافة لينا، ونتمنى لك دوام التوفيق والنجاح.\n\nإدارة الجروب 🌹\n—"
];

// ====== الأرقام المصرية المستخرجة من ملفك ======
const NUMBERS = [
    "201001270932","201001547639","201001912336","201002832372","201003462803","201003748831","201003795089","201005172285","201005778539","201006588575",
    "201008155165","201008762825","201009334020","201009934512","201010112077","201010489519","201010898384","201010934761","201010981606","201011655196",
    "201011878947","201012037160","201012369140","201012373425","201012539691","201012609679","201012764351","201012843220","201012876884","201013034526",
    "201013454641","201013786046","201014092357","201014209587","201014337249","201014511321","201015346085","201015628664","201015630647","201015723397",
    "201015784463","201015874720","201016556147","201016556903","201016646509","201016908836","201016989299","201017327836","201017777393","201017777926",
    "201018060724","201018068940","201018268068","201018518556","201019078405","201019199238","201019588821","201019738973","201019844000","201020336391",
    "201020539929","201020592830","201021012850","201021822661","201021831813","201021893527","201022371749","201022506859","201024872764","201025380109",
    "201026621735","201027012527","201027304227","201029032957","201029806444","201030869286","201030971621","201031121622","201031833304","201032527195",
    "201032576910","201032932945","201033139602","201033379872","201033536908","201033541916","201033951741","201034060153","201034350818","201034567203",
    "201034635429","201034716818","201034827731","201034919212","201035886455","201036387042","201037473707","201037909759","201038575493","201038803953",
    "201040713814","201042943171","201044503417","201044674730","201044788648","201050272447","201050315118","201050847585","201055801435","201060335940",
    "201060533103","201061086671","201061385692","201061414016","201061443752","201061984404","201062016737","201062441409","201063856317","201064921538",
    "201065027927","201065038189","201065229473","201065258960","201065393594","201065527310","201065608219","201065818634","201065895985","201065976760",
    "201066182977","201066313945","201067034434","201067098547","201067217310","201067360759","201067656914","201069804405","201069889986","201070105566",
    "201070618682","201070652618","201080982162","201090240069","201090275703","201090613059","201090644426","201090776399","201091059760","201091391851",
    "201091464908","201091525793","201092946880","201093495458","201093548324","201094312121","201094345885","201094944147","201095589449","201095965094",
    "201096630560","201096690803","201096692005","201097255692","201099034097","201099060958","201099264367","201099440352","201099522138","201099795705",
    "201100292748","201100498317","201100520478","201100722838","201100822056","201100835562","201100981755","201101250733","201101265879","201101878246",
    "201101936654","201102136895","201102550198","201103051399","201103401061","201103635109","201104251896","201104423662","201104746635","201104763569",
    "201104903418","201105294626","201105682603","201106246926","201106246929","201107031709","201107046793","201107085941","201107623108","201108056652",
    "201108072013","201108127822","201108457145","201109091028","201109436166","201110602816","201110685266","201110855074","201111087506","201112219423",
    "201113181454","201113235284","201113469646","201113575209","201114470837","201115437122","201115861236","201116051735","201116168227","201116475575",
    "201116930305","201116931564","201117348581","201117470571","201117505108","201117588751","201118672337","201119023892","201119169406","201119472817",
    "201119571462","201119915918","201120193566","201120516839","201120542090","201120667603","201121553979","201122009064","201122913069","201123466263",
    "201123539572","201123679706","201124001828","201124007327","201124061730","201124552045","201125185984","201125428210","201125891935","201125930281",
    "201126648890","201126651072","201127072883","201127277090","201128081332","201128379488","201128926296","201129088416","201129364942","201130669215",
    "201130674422","201130801436","201131086597","201131272951","201131318947","201132170837","201132492752","201133103352","201133158954","201133550780",
    "201133599105","201133825692","201140160776","201140304697","201140317721","201140469105","201140494773","201140530868","201140560438","201140738647",
    "201140931757","201141149973","201141359774","201141415687","201142007244","201142925298","201143301851","201143508097","201143822326","201144291828",
    "201145233001","201145297047","201145902936","201146612675","201147698969","201148032296","201148115710","201149417236","201150083251","201150936246",
    "201150959498","201152376376","201152419825","201152893091","201152926822","201153591620","201153681127","201154345566","201154360104","201154539520",
    "201154645597","201156347616","201157037091","201157948016","201157996783","201158110707","201202837031","201203608200","201204721979","201205288756",
    "201205422757","201206217701","201207208472","201207689445","201207709938","201207975064","201208298828","201208555325","201208973188","201208989228",
    "201210212970","201211825957","201212065862","201212072934","201212116021","201212136006","201212333125","201212555427","201220167668","201220585054",
    "201220891452","201221064288","201221202248","201221477433","201221481255","201221601642","201221814144","201222968350","201223163318","201223458373",
    "201224385700","201224737268","201224932104","201225920949","201226659429","201227522603","201229207425","201229225233","201229411921","201270550200",
    "201271043942","201272172986","201278745405","201279440568","201279448632","201279918927","201280635487","201282254392","201286479630","201286908638",
    "201287211697","201287761466","201288748372","201289060330","201289234715","201500669561","201500925311","201501019313","201501915242","201503564696",
    "201503696123","201503931453","201505028652","201507053105","201507333190","201507728810","201507927535","201508388742","201508423452","201509914017",
    "201515394908","201550199206","201551244179","201551640673","201551711898","201551841740","201552388508","201552833656","201552936990","201553306223",
    "201553558093","201554481405","201554521167","201554558013","201554590674","201555144948","201555186588","201555432838","201555857798","201556626800",
    "201557044762","201557359675","201557793790","201557870469","201558061164","201558312313","201558694730","201558943658","201559060882","201559897115"
];

const AUTH_DIR = 'auth';
const STATE_FILE = 'state.json';
const LOCK_FILE = 'bot.lock';

const MODE = process.argv.includes('--pair') ? 'pair'
           : process.argv.includes('--status') ? 'status'
           : process.argv.includes('--run') ? 'run'
           : 'help';

const TEST_MODE = process.argv.includes('--test');
const TEST_LIMIT = 10;

fs.mkdirSync(AUTH_DIR, { recursive: true });
const logger = pino({ level: 'silent' });
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const todayStr = () => new Date().toISOString().slice(0, 10);

function atomicWrite(file, content) {
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, content);
    fs.renameSync(tmp, file);
}

function loadState() {
    if (fs.existsSync(STATE_FILE)) {
        try {
            const s = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
            if (s.date !== todayStr()) {
                s.date = todayStr();
                s.accountSentToday = {};
            }
            s.targets = s.targets || {};
            s.accountSentToday = s.accountSentToday || {};
            return s;
        } catch (_) {}
    }
    return { date: todayStr(), targets: {}, accountSentToday: {} };
}

function saveState(state) {
    atomicWrite(STATE_FILE, JSON.stringify(state, null, 2));
}

function getMessageForAccount(accIndex) {
    const variants = MESSAGE_VARIANTS;
    if (!CONFIG.useMessageVariants || variants.length === 0) return variants[0];
    return variants[accIndex % variants.length];
}

function acquireLock() {
    if (fs.existsSync(LOCK_FILE)) {
        const pid = parseInt(fs.readFileSync(LOCK_FILE, 'utf8'), 10);
        let alive = false;
        try { process.kill(pid, 0); alive = true; } catch (_) {}
        if (alive && pid !== process.pid) {
            console.error(`🛑 البوت شغال بالفعل (PID: ${pid}).`);
            process.exit(1);
        }
    }
    fs.writeFileSync(LOCK_FILE, String(process.pid));
}

function releaseLock() {
    try { fs.unlinkSync(LOCK_FILE); } catch (_) {}
}

async function openSocket(acc, { requestCode = false } = {}) {
    const authFolder = path.join(AUTH_DIR, acc.id);
    const { state, saveCreds } = await useMultiFileAuthState(authFolder);

    let version;
    try {
        const v = await fetchLatestBaileysVersion();
        version = v.version;
    } catch (_) {}

    const sock = makeWASocket({
        version,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger)
        },
        printQRInTerminal: false,
        logger,
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
        defaultQueryTimeoutMs: 60000,
        syncFullHistory: false,
        markOnlineOnConnect: false,
        generateHighQualityLinkPreview: false
    });

    sock.ev.on('creds.update', saveCreds);

    if (requestCode && !sock.authState.creds.registered) {
        const phone = acc.phone.replace(/[^0-9]/g, '');
        await delay(1500);
        const code = await sock.requestPairingCode(phone);
        const formatted = code.match(/.{1,4}/g)?.join('-') || code;
        console.log('\n════════════════════════════════════════');
        console.log(`🔑 رمز اقتران (${acc.name} - +${phone}):`);
        console.log(`   ${formatted}`);
        console.log('📲 واتساب ← الأجهزة المرتبطة ← ربط جهاز ← الربط برقم الهاتف ← اكتب الرمز');
        console.log('════════════════════════════════════════\n');
    }

    return sock;
}

function waitForOpen(sock, timeoutMs = 120000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            sock.ev.off('connection.update', onUpdate);
            reject(new Error('انتهى وقت انتظار الاتصال'));
        }, timeoutMs);

        const onUpdate = ({ connection, lastDisconnect }) => {
            if (connection === 'open') {
                clearTimeout(timer);
                sock.ev.off('connection.update', onUpdate);
                resolve();
            } else if (connection === 'close') {
                const code = lastDisconnect?.error?.output?.statusCode;
                if (code === DisconnectReason.loggedOut) {
                    clearTimeout(timer);
                    sock.ev.off('connection.update', onUpdate);
                    reject(new Error('تم تسجيل الخروج'));
                }
            }
        };
        sock.ev.on('connection.update', onUpdate);
    });
}

async function pairAllAccounts() {
    console.log(`\n🔗 ربط ${ACCOUNTS.length} حسابات...\n`);
    for (const acc of ACCOUNTS) {
        const credsPath = path.join(AUTH_DIR, acc.id, 'creds.json');
        if (fs.existsSync(credsPath)) {
            console.log(`✅ ${acc.name} (+${acc.phone}) مربوط بالفعل — تخطي.`);
            continue;
        }
        console.log(`\n▶️  ربط: ${acc.name} (+${acc.phone})`);
        try {
            const sock = await openSocket(acc, { requestCode: true });
            await waitForOpen(sock);
            console.log(`✅ تم ربط ${acc.name} بنجاح!`);
            try { sock.end(); } catch (_) {}
        } catch (e) {
            console.error(`❌ فشل ربط ${acc.name}: ${e.message}`);
        }
        await delay(3000);
    }
    console.log('\n🎉 انتهى الربط. الخطوة التالية: node index.js --run --test');
}

function printStatus() {
    const numbers = NUMBERS;
    const state = loadState();
    const targets = state.targets || {};
    const sent = Object.values(targets).filter(t => t.status === 'sent').length;
    const skipped = Object.values(targets).filter(t => t.status === 'skipped').length;
    const failed = Object.values(targets).filter(t => t.status === 'failed').length;
    console.log('════════════════════════════════════════');
    console.log(`📋 إجمالي الأرقام: ${numbers.length}`);
    console.log(`✅ تم الإرسال: ${sent}`);
    console.log(`⏭️  مش على واتساب: ${skipped}`);
    console.log(`❌ فشل: ${failed}`);
    console.log(`⏳ متبقي: ${numbers.length - sent - skipped}`);
    console.log('— رسائل اليوم لكل حساب —');
    ACCOUNTS.forEach(acc => {
        console.log(`   • ${acc.name}: ${state.accountSentToday[acc.id] || 0}/${CONFIG.limitPerAccount}`);
    });
    console.log('════════════════════════════════════════');
}

async function runRotation() {
    acquireLock();
    const numbers = NUMBERS;
    const state = loadState();
    const targets = state.targets;
    const remaining = numbers.filter(n => !targets[n]);

    console.log(`📋 الإجمالي: ${numbers.length} | متبقي: ${remaining.length}`);
    if (remaining.length === 0) {
        console.log('✅ كل الأرقام تمت معالجتها!');
        releaseLock();
        return;
    }

    const limitPerAccount = TEST_MODE ? TEST_LIMIT : CONFIG.limitPerAccount;
    const sessions = [];

    for (let i = 0; i < ACCOUNTS.length; i++) {
        const acc = ACCOUNTS[i];
        if (!fs.existsSync(path.join(AUTH_DIR, acc.id, 'creds.json'))) {
            console.log(`⏭️  تخطي ${acc.name}: غير مربوط.`);
            continue;
        }
        console.log(`🔌 توصيل ${acc.name} (+${acc.phone})...`);
        try {
            const sock = await openSocket(acc);
            await waitForOpen(sock);
            sessions.push({ acc, index: i, sock, alive: true, message: getMessageForAccount(i) });
        } catch (e) {
            console.error(`❌ فشل توصيل ${acc.name}: ${e.message}`);
        }
    }

    if (sessions.length === 0) {
        console.error('❌ مفيش أي حساب مربوط! شغّل --pair الأول.');
        releaseLock();
        return;
    }

    console.log(`\n🔁 التبديل شغال بين ${sessions.length} حسابات (حد ${limitPerAccount}/حساب)...\n`);
    let rr = 0, processed = 0;

    for (const num of remaining) {
        if (targets[num]) continue;

        let chosen = null;
        for (let t = 0; t < sessions.length; t++) {
            const cand = sessions[rr % sessions.length];
            rr++;
            if (!cand.alive) continue;
            if ((state.accountSentToday[cand.acc.id] || 0) < limitPerAccount) {
                chosen = cand;
                break;
            }
        }

        if (!chosen) {
            console.log('\n🛑 كل الحسابات وصلت للحد اليومي. كمل بكرة.');
            break;
        }

        const jidInput = `${num}@s.whatsapp.net`;
        try {
            const [check] = await chosen.sock.onWhatsApp(jidInput);
            if (!check?.exists) {
                targets[num] = { status: 'skipped', at: new Date().toISOString() };
                saveState(state);
                console.log(`[${chosen.acc.id}] ${num} ⏭️ مش على واتساب`);
                processed++;
                await delay(rand(5, 10) * 1000);
                continue;
            }

            const targetJid = check.jid || jidInput;
            try {
                await chosen.sock.sendPresenceUpdate('composing', targetJid);
                await delay(rand(CONFIG.composingMinSec, CONFIG.composingMaxSec) * 1000);
            } catch (_) {}

            await chosen.sock.sendMessage(targetJid, { text: chosen.message });
            await chosen.sock.sendPresenceUpdate('paused', targetJid).catch(() => {});

            state.accountSentToday[chosen.acc.id] = (state.accountSentToday[chosen.acc.id] || 0) + 1;
            targets[num] = {
                status: 'sent',
                account: chosen.acc.id,
                jid: targetJid,
                at: new Date().toISOString()
            };
            saveState(state);
            processed++;
            console.log(`[${chosen.acc.id}] ${num} ✅ (${state.accountSentToday[chosen.acc.id]}/${limitPerAccount}) | ${processed}/${remaining.length}`);
        } catch (err) {
            console.log(`[${chosen.acc.id}] ${num} ❌ ${err.message}`);
            if (/banned|blocked|forbidden|logged out/i.test(err.message)) {
                console.log(`🛑 ${chosen.acc.name} اتحظر/اتقفل — استبعاد.`);
                chosen.alive = false;
            } else {
                targets[num] = { status: 'failed', error: err.message, at: new Date().toISOString() };
                saveState(state);
            }
        }

        if (TEST_MODE && processed >= TEST_LIMIT) {
            console.log(`\n🧪 انتهى وضع الاختبار (${TEST_LIMIT} رسالة).`);
            break;
        }

        const waitSec = rand(CONFIG.delayMinSec, CONFIG.delayMaxSec);
        process.stdout.write(`   ⏳ انتظار ${waitSec} ثانية...\r`);
        await delay(waitSec * 1000);
    }

    for (const s of sessions) { try { s.sock.end(); } catch (_) {} }
    releaseLock();
}

process.on('SIGINT', () => { releaseLock(); process.exit(0); });
process.on('SIGTERM', () => { releaseLock(); process.exit(0); });

(async () => {
    if (MODE === 'pair') return pairAllAccounts();
    if (MODE === 'status') return printStatus();
    if (MODE === 'run') return runRotation();
    console.log('الأوامر: --pair | --run | --run --test | --status');
})();
