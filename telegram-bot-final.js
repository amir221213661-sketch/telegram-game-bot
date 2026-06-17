export default {
  async fetch(request, env) {
    if (request.method === 'POST') {
      const update = await request.json();
      
      // Handle regular messages
      if (update.message) {
        await handleMessage(update.message, env);
      }
      
      // Handle callback queries (button clicks)
      if (update.callback_query) {
        await handleCallbackQuery(update.callback_query, env);
      }
      
      return new Response('OK', { status: 200 });
    }
    return new Response('Bot is running', { status: 200 });
  }
};

// تعریف شغل‌ها
const JOBS = {
  1: {
    name: 'راننده تاکسی',
    words: ['تاکسی', 'رانندگی', 'سرویس', 'مسافر', 'جاده'],
    basePoints: 10,
    cooldown: 300
  },
  2: {
    name: 'برنامه‌نویس',
    words: ['کد', 'برنامه', 'سافتور', 'الگوریتم', 'دیتا'],
    basePoints: 20,
    cooldown: 600
  },
  3: {
    name: 'معلم',
    words: ['کلاس', 'درس', 'دانش‌آموز', 'آموزش', 'مدرسه'],
    basePoints: 15,
    cooldown: 450
  },
  4: {
    name: 'پزشک',
    words: ['بیمار', 'درمان', 'دارو', 'بیماری', 'درد'],
    basePoints: 25,
    cooldown: 900
  },
  5: {
    name: 'سرآشپز',
    words: ['غذا', 'آشپزخانه', 'طعم', 'نمک', 'پخت'],
    basePoints: 18,
    cooldown: 500
  },
  6: {
    name: 'فروشنده',
    words: ['فروش', 'مشتری', 'قیمت', 'خریداری', 'سود'],
    basePoints: 12,
    cooldown: 350
  },
  7: {
    name: 'مهندس',
    words: ['ساخت', 'طرح', 'ریاضی', 'محاسبه', 'پروژه'],
    basePoints: 22,
    cooldown: 700
  },
  8: {
    name: 'هنرمند',
    words: ['نقاشی', 'هنر', 'رنگ', 'خلاقیت', 'شکل'],
    basePoints: 16,
    cooldown: 480
  },
  9: {
    name: 'فارسی‌دان',
    words: ['لغت', 'معنی', 'فارسی', 'ادبیات', 'شاعری'],
    basePoints: 14,
    cooldown: 400
  },
  10: {
    name: 'ورزشکار',
    words: ['ورزش', 'تمرین', 'قدرت', 'سرعت', 'مسابقه'],
    basePoints: 17,
    cooldown: 550
  }
};

// فروشگاه
const SHOP_ITEMS = {
  cat: { name: '🐱 گربه', price: 500, emoji: '🐱' },
  food: { name: '🍖 غذا', price: 100, emoji: '🍖' },
  water: { name: '💧 آب', price: 50, emoji: '💧' },
  book: { name: '📚 کتاب', price: 300, emoji: '📚' },
  toy: { name: '🎮 اسباب‌بازی', price: 200, emoji: '🎮' },
  flower: { name: '🌹 گل', price: 150, emoji: '🌹' },
  medal: { name: '🏅 مدال', price: 1000, emoji: '🏅' }
};

async function handleMessage(message, env) {
  const chatId = message.chat.id;
  const userId = message.from.id;
  const username = message.from.username || message.from.first_name || 'User';
  const text = message.text || '';
  const db = env.DB;

  // اگر ربات به گروه اضافه شد
  if (message.new_chat_members) {
    const botAdded = message.new_chat_members.some(m => m.is_bot);
    if (botAdded) {
      await saveGroupOwner(env, chatId, userId, username);
      await sendMessage(env, chatId, 
        `🤖 سلام! من ربات بازی تلگرامی هستم\n\n📋 دستورات:\n/شروع - ثبت نام و شروع\n/کار - انجام کار\n/پروف - پروفایل\n/بانک - سیستم بانک\n/دزدی - سرقت پول\n/فروشگاه - خرید اشیا\n/راهنما - راهنمای کامل`);
      return;
    }
  }

  // دستورات
  if (text === '/شروع' || text === '/start') {
    await initUser(env, userId, username);
    await sendMessage(env, chatId, `🎮 سلام ${message.from.first_name}!\n\nحساب شما ایجاد شد. برای شروع /کار را وارد کنید.`);
  } 
  else if (text === '/کار') {
    await startJob(env, chatId, userId, db);
  } 
  else if (text === '/پروف') {
    await showProfile(env, chatId, userId, db);
  } 
  else if (text === '/دزدی') {
    await handleTheft(env, chatId, userId, db);
  } 
  else if (text === '/بانک') {
    await showBankMenu(env, chatId, userId);
  } 
  else if (text === '/فروشگاه') {
    await showShop(env, chatId, userId);
  } 
  else if (text === '/راهنما') {
    await showHelp(env, chatId);
  }
  else if (text !== '') {
    // پیام عادی - نادیده بگیر
  }
}

async function handleCallbackQuery(query, env) {
  const userId = query.from.id;
  const chatId = query.message.chat.id;
  const data = query.data;
  const db = env.DB;

  try {
    // دکمه‌های شغل
    if (data.startsWith('job_select_')) {
      const jobId = parseInt(data.split('_')[2]);
      await selectJobAndAsk(env, chatId, userId, jobId, db);
      await answerCallbackQuery(env, query.id, '✅ شغل انتخاب شد');
    }
    // دکمه‌های پاسخ کلمات
    else if (data.startsWith('word_')) {
      const parts = data.split('_');
      const isCorrect = parts[1] === 'correct';
      await handleWordAnswer(env, chatId, userId, isCorrect, db, query.id);
    }
    // دکمه‌های بانک
    else if (data.startsWith('bank_')) {
      const action = data.split('_')[1];
      await handleBankAction(env, chatId, userId, action, db, query.id);
    }
    // دکمه‌های واریز
    else if (data.startsWith('deposit_')) {
      const amount = parseInt(data.split('_')[1]);
      await deposit(env, chatId, userId, amount, db, query.id);
    }
    // دکمه‌های برداشت
    else if (data.startsWith('withdraw_')) {
      const amount = parseInt(data.split('_')[1]);
      await withdraw(env, chatId, userId, amount, db, query.id);
    }
    // دکمه‌های خرید
    else if (data.startsWith('shop_')) {
      const itemKey = data.split('_')[1];
      await buyItem(env, chatId, userId, itemKey, db, query.id);
    }

    // حذف پیام قدیم برای صفحه پاک‌تر
    await deleteMessage(env, chatId, query.message.message_id);
  } catch (error) {
    console.error('Error in callback query:', error);
    await answerCallbackQuery(env, query.id, '❌ خطایی رخ داد');
  }
}

async function initUser(env, userId, username) {
  const db = env.DB;
  try {
    const existing = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
    
    if (!existing) {
      await db.prepare(
        'INSERT INTO users (user_id, username, money, bank_money, points, inventory) VALUES (?, ?, ?, ?, ?, ?)'
      ).bind(userId, username, 1000, 0, 0, '{}').run();
    }
  } catch (error) {
    console.error('Error in initUser:', error);
  }
}

async function startJob(env, chatId, userId, db) {
  try {
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
    
    if (!user) {
      await sendMessage(env, chatId, '❌ لطفا ابتدا /شروع را انجام دهید');
      return;
    }

    // بررسی cooldown
    const now = Math.floor(Date.now() / 1000);
    const lastJob = await db.prepare(
      'SELECT * FROM job_cooldown WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
    ).bind(userId).first();
    
    if (lastJob) {
      const elapsed = now - lastJob.created_at;
      const currentJob = JOBS[lastJob.job_id];
      if (elapsed < currentJob.cooldown) {
        const remaining = currentJob.cooldown - elapsed;
        await sendMessage(env, chatId, `⏳ باید ${Math.ceil(remaining)} ثانیه صبر کنید`);
        return;
      }
    }

    // نمایش منو انتخاب شغل
    const keyboard = {
      inline_keyboard: [
        [{ text: `${JOBS[1].name} (${JOBS[1].basePoints} پ)`, callback_data: 'job_select_1' },
         { text: `${JOBS[2].name} (${JOBS[2].basePoints} پ)`, callback_data: 'job_select_2' }],
        [{ text: `${JOBS[3].name} (${JOBS[3].basePoints} پ)`, callback_data: 'job_select_3' },
         { text: `${JOBS[4].name} (${JOBS[4].basePoints} پ)`, callback_data: 'job_select_4' }],
        [{ text: `${JOBS[5].name} (${JOBS[5].basePoints} پ)`, callback_data: 'job_select_5' },
         { text: `${JOBS[6].name} (${JOBS[6].basePoints} پ)`, callback_data: 'job_select_6' }],
        [{ text: `${JOBS[7].name} (${JOBS[7].basePoints} پ)`, callback_data: 'job_select_7' },
         { text: `${JOBS[8].name} (${JOBS[8].basePoints} پ)`, callback_data: 'job_select_8' }],
        [{ text: `${JOBS[9].name} (${JOBS[9].basePoints} پ)`, callback_data: 'job_select_9' },
         { text: `${JOBS[10].name} (${JOBS[10].basePoints} پ)`, callback_data: 'job_select_10' }]
      ]
    };

    await sendMessage(env, chatId, '🎯 شغل را انتخاب کنید:', JSON.stringify(keyboard));
  } catch (error) {
    console.error('Error in startJob:', error);
    await sendMessage(env, chatId, '❌ خطایی رخ داد');
  }
}

async function selectJobAndAsk(env, chatId, userId, jobId, db) {
  try {
    const job = JOBS[jobId];
    if (!job) return;

    const now = Math.floor(Date.now() / 1000);
    
    // ذخیره شغل فعال
    await db.prepare(
      'INSERT INTO active_jobs (user_id, job_id, created_at, words) VALUES (?, ?, ?, ?)'
    ).bind(userId, jobId, now, JSON.stringify(job.words)).run();

    // انتخاب کلمه صحیح
    const correctWord = job.words[Math.floor(Math.random() * job.words.length)];
    
    // انتخاب کلمات اشتباه
    const wrongWords = job.words.filter(w => w !== correctWord);
    const selectedWrong = wrongWords.sort(() => 0.5 - Math.random()).slice(0, 3);
    
    // مرتب‌کردن تصادفی
    let allWords = [correctWord, ...selectedWrong];
    allWords = allWords.sort(() => 0.5 - Math.random());

    // ایجاد دکمه‌ها
    const keyboard = {
      inline_keyboard: [
        allWords.slice(0, 2).map((word) => ({
          text: word,
          callback_data: `word_${word === correctWord ? 'correct' : 'wrong'}_${userId}`
        })),
        allWords.slice(2).map((word) => ({
          text: word,
          callback_data: `word_${word === correctWord ? 'correct' : 'wrong'}_${userId}`
        }))
      ]
    };

    const jobText = `
🎯 **شغل:** ${job.name}

کدام کلمه مرتبط با این شغل است؟

⏱️ محدودیت زمانی: ${job.cooldown} ثانیه
💰 پایه پوینت: ${job.basePoints}

(سرعت پاسخ = پوینت بیشتر)`;

    await sendMessage(env, chatId, jobText, JSON.stringify(keyboard));
  } catch (error) {
    console.error('Error in selectJobAndAsk:', error);
  }
}

async function handleWordAnswer(env, chatId, userId, isCorrect, db, queryId) {
  try {
    const now = Math.floor(Date.now() / 1000);
    const activeJob = await db.prepare(
      'SELECT * FROM active_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
    ).bind(userId).first();

    if (!activeJob) {
      await answerCallbackQuery(env, queryId, '⚠️ شغل فعالی وجود ندارد');
      return;
    }

    const job = JOBS[activeJob.job_id];
    const responseTime = now - activeJob.created_at;

    if (responseTime > job.cooldown) {
      await sendMessage(env, chatId, '⏰ زمان شما تمام شد!');
      await db.prepare('DELETE FROM active_jobs WHERE user_id = ?').bind(userId).run();
      await answerCallbackQuery(env, queryId, '❌ زمان تمام شد');
      return;
    }

    if (!isCorrect) {
      await sendMessage(env, chatId, '❌ جواب اشتباه است!');
      await db.prepare('DELETE FROM active_jobs WHERE user_id = ?').bind(userId).run();
      await db.prepare('INSERT INTO job_cooldown (user_id, job_id, created_at) VALUES (?, ?, ?)').bind(userId, activeJob.job_id, now).run();
      await answerCallbackQuery(env, queryId, '❌ جواب اشتباه');
      return;
    }

    // محاسبه پوینت
    let points = job.basePoints;
    const speedBonus = Math.max(0, job.basePoints - Math.floor(responseTime / 10));
    points = Math.max(job.basePoints / 2, speedBonus);

    // بروزرسانی کاربر
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
    const newMoney = user.money + Math.floor(points);
    const newPoints = user.points + points;

    await db.prepare('UPDATE users SET money = ?, points = ? WHERE user_id = ?').bind(newMoney, newPoints, userId).run();

    // ثبت cooldown
    await db.prepare('INSERT INTO job_cooldown (user_id, job_id, created_at) VALUES (?, ?, ?)').bind(userId, activeJob.job_id, now).run();

    // حذف شغل فعال
    await db.prepare('DELETE FROM active_jobs WHERE user_id = ?').bind(userId).run();

    const resultText = `✅ **تبریک!**

💰 کسب کردید: ${Math.floor(points)} ریال
⭐ پوینت: ${points.toFixed(2)}
⏱️ زمان: ${responseTime} ثانیه`;

    await sendMessage(env, chatId, resultText);
    await answerCallbackQuery(env, queryId, '✅ جواب صحیح!');
  } catch (error) {
    console.error('Error in handleWordAnswer:', error);
    await answerCallbackQuery(env, queryId, '❌ خطایی رخ داد');
  }
}

async function showProfile(env, chatId, userId, db) {
  try {
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
    
    if (!user) {
      await sendMessage(env, chatId, '❌ لطفا ابتدا /شروع را انجام دهید');
      return;
    }

    const inventory = JSON.parse(user.inventory || '{}');
    let inventoryStr = '📦 خالی';
    
    if (Object.keys(inventory).length > 0) {
      inventoryStr = Object.entries(inventory)
        .map(([key, count]) => `${SHOP_ITEMS[key]?.emoji} x${count}`)
        .join(' | ');
    }

    const profileText = `
👤 **پروفایل شما**

👤 نام: ${user.username}
💰 پول: ${user.money} ریال
🏦 بانک: ${user.bank_money} ریال
⭐ کل پوینت: ${user.points.toFixed(2)}
📦 موجودی: ${inventoryStr}

📊 سود بانک: 2% ماهیانه`;

    await sendMessage(env, chatId, profileText);
  } catch (error) {
    console.error('Error in showProfile:', error);
    await sendMessage(env, chatId, '❌ خطایی رخ داد');
  }
}

async function handleTheft(env, chatId, userId, db) {
  try {
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
    
    if (!user) {
      await sendMessage(env, chatId, '❌ لطفا ابتدا /شروع را انجام دهید');
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    const lastTheft = await db.prepare(
      'SELECT * FROM theft_log WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
    ).bind(userId).first();
    
    if (lastTheft && (now - lastTheft.created_at) < 1800) {
      const remaining = 1800 - (now - lastTheft.created_at);
      const minutes = Math.ceil(remaining / 60);
      await sendMessage(env, chatId, `⏳ باید ${minutes} دقیقه صبر کنید`);
      return;
    }

    const success = Math.random() < 0.6;
    
    if (success) {
      const stealAmount = Math.floor(Math.random() * 200) + 50;
      const newMoney = Math.max(0, user.money - stealAmount);
      
      await db.prepare('UPDATE users SET money = ? WHERE user_id = ?').bind(newMoney, userId).run();
      await db.prepare('INSERT INTO theft_log (user_id, amount, success, created_at) VALUES (?, ?, ?, ?)').bind(userId, stealAmount, 1, now).run();
      
      await sendMessage(env, chatId, `✅ **سرقت موفق!**\n\n💸 ${stealAmount} ریال دزدید`);
    } else {
      const penalty = Math.floor(Math.random() * 100) + 50;
      const newMoney = Math.max(0, user.money - penalty);
      
      await db.prepare('UPDATE users SET money = ? WHERE user_id = ?').bind(newMoney, userId).run();
      await db.prepare('INSERT INTO theft_log (user_id, amount, success, created_at) VALUES (?, ?, ?, ?)').bind(userId, penalty, 0, now).run();
      
      await sendMessage(env, chatId, `❌ **سرقت ناموفق!**\n\n🚨 جریمه: ${penalty} ریال`);
    }
  } catch (error) {
    console.error('Error in handleTheft:', error);
    await sendMessage(env, chatId, '❌ خطایی رخ داد');
  }
}

async function showBankMenu(env, chatId, userId) {
  const keyboard = {
    inline_keyboard: [
      [
        { text: '💳 واریز', callback_data: `bank_deposit_${userId}` },
        { text: '💵 برداشت', callback_data: `bank_withdraw_${userId}` }
      ],
      [
        { text: '📊 اطلاعات', callback_data: `bank_info_${userId}` }
      ]
    ]
  };

  await sendMessage(env, chatId, '🏦 **سیستم بانک**\n\nچه کاری می‌خواهید انجام دهید؟', JSON.stringify(keyboard));
}

async function handleBankAction(env, chatId, userId, action, db, queryId) {
  try {
    if (action === 'deposit') {
      const keyboard = {
        inline_keyboard: [
          [{ text: '100', callback_data: `deposit_100_${userId}` }, { text: '500', callback_data: `deposit_500_${userId}` }],
          [{ text: '1000', callback_data: `deposit_1000_${userId}` }, { text: '5000', callback_data: `deposit_5000_${userId}` }]
        ]
      };
      await sendMessage(env, chatId, '💳 مبلغ واریزی را انتخاب کنید:', JSON.stringify(keyboard));
    } 
    else if (action === 'withdraw') {
      const keyboard = {
        inline_keyboard: [
          [{ text: '100', callback_data: `withdraw_100_${userId}` }, { text: '500', callback_data: `withdraw_500_${userId}` }],
          [{ text: '1000', callback_data: `withdraw_1000_${userId}` }, { text: '5000', callback_data: `withdraw_5000_${userId}` }]
        ]
      };
      await sendMessage(env, chatId, '💵 مبلغ برداشتی را انتخاب کنید:', JSON.stringify(keyboard));
    } 
    else if (action === 'info') {
      const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
      const infoText = `
📊 **اطلاعات بانک**

💰 موجودی نقد: ${user.money} ریال
🏦 موجودی بانک: ${user.bank_money} ریال

📈 سود ماهیانه: %2
💸 سود قابل دریافت: ${Math.floor(user.bank_money * 0.02)} ریال`;
      
      await sendMessage(env, chatId, infoText);
    }
    await answerCallbackQuery(env, queryId, '✅');
  } catch (error) {
    console.error('Error in handleBankAction:', error);
    await answerCallbackQuery(env, queryId, '❌ خطا');
  }
}

async function deposit(env, chatId, userId, amount, db, queryId) {
  try {
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();

    if (user.money < amount) {
      await answerCallbackQuery(env, queryId, '❌ پول کافی ندارید');
      await sendMessage(env, chatId, `❌ پول کافی ندارید\n\nموجودی: ${user.money} ریال`);
      return;
    }

    const newMoney = user.money - amount;
    const newBank = user.bank_money + amount;

    await db.prepare('UPDATE users SET money = ?, bank_money = ? WHERE user_id = ?').bind(newMoney, newBank, userId).run();
    await db.prepare('INSERT INTO bank_transactions (user_id, type, amount) VALUES (?, ?, ?)').bind(userId, 'deposit', amount).run();

    await sendMessage(env, chatId, `✅ **واریز موفق!**\n\n💳 ${amount} ریال به بانک واریز شد`);
    await answerCallbackQuery(env, queryId, '✅ واریز شد');
  } catch (error) {
    console.error('Error in deposit:', error);
    await answerCallbackQuery(env, queryId, '❌ خطا');
  }
}

async function withdraw(env, chatId, userId, amount, db, queryId) {
  try {
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();

    if (user.bank_money < amount) {
      await answerCallbackQuery(env, queryId, '❌ موجودی بانک کافی ندارید');
      await sendMessage(env, chatId, `❌ موجودی بانک کافی ندارید\n\nموجودی بانک: ${user.bank_money} ریال`);
      return;
    }

    const newMoney = user.money + amount;
    const newBank = user.bank_money - amount;

    await db.prepare('UPDATE users SET money = ?, bank_money = ? WHERE user_id = ?').bind(newMoney, newBank, userId).run();
    await db.prepare('INSERT INTO bank_transactions (user_id, type, amount) VALUES (?, ?, ?)').bind(userId, 'withdraw', amount).run();

    await sendMessage(env, chatId, `✅ **برداشت موفق!**\n\n💵 ${amount} ریال برداشت شد`);
    await answerCallbackQuery(env, queryId, '✅ برداشت شد');
  } catch (error) {
    console.error('Error in withdraw:', error);
    await answerCallbackQuery(env, queryId, '❌ خطا');
  }
}

async function showShop(env, chatId, userId) {
  const keyboard = { inline_keyboard: [] };
  let shopText = '🛍️ **فروشگاه**\n\n';
  
  Object.entries(SHOP_ITEMS).forEach(([key, item], idx) => {
    shopText += `${item.emoji} **${item.name}** - ${item.price} ریال\n`;
    if (idx % 2 === 0) {
      keyboard.inline_keyboard.push([
        { text: `خرید ${item.emoji}`, callback_data: `shop_${key}_${userId}` }
      ]);
    } else {
      keyboard.inline_keyboard[keyboard.inline_keyboard.length - 1].push(
        { text: `خرید ${item.emoji}`, callback_data: `shop_${key}_${userId}` }
      );
    }
  });

  await sendMessage(env, chatId, shopText, JSON.stringify(keyboard));
}

async function buyItem(env, chatId, userId, itemKey, db, queryId) {
  try {
    const user = await db.prepare('SELECT * FROM users WHERE user_id = ?').bind(userId).first();
    const item = SHOP_ITEMS[itemKey];

    if (!item) {
      await answerCallbackQuery(env, queryId, '❌ چنین چیزی وجود ندارد');
      return;
    }

    if (user.money < item.price) {
      await answerCallbackQuery(env, queryId, '❌ پول کافی ندارید');
      await sendMessage(env, chatId, `❌ پول کافی ندارید\n\nنیاز: ${item.price}\nموجودی: ${user.money}`);
      return;
    }

    const inventory = JSON.parse(user.inventory || '{}');
    inventory[itemKey] = (inventory[itemKey] || 0) + 1;
    const newMoney = user.money - item.price;

    await db.prepare('UPDATE users SET money = ?, inventory = ? WHERE user_id = ?').bind(newMoney, JSON.stringify(inventory), userId).run();

    await sendMessage(env, chatId, `✅ **خرید موفق!**\n\n${item.emoji} ${item.name} را خریدید\n\n💰 موجودی باقی‌مانده: ${newMoney}`);
    await answerCallbackQuery(env, queryId, `✅ ${item.emoji} خریدید`);
  } catch (error) {
    console.error('Error in buyItem:', error);
    await answerCallbackQuery(env, queryId, '❌ خطا');
  }
}

async function showHelp(env, chatId) {
  const help = `📖 **راهنمای ربات 🎮**

━━━━━━━━━━━━━━━━━━━━━━━━
**🎯 سیستم کار**
/کار - انجام کار و کسب درآمد
• 10 شغل مختلف
• سرعت = پوینت بیشتر
• هر شغل cooldown دارد

━━━━━━━━━━━━━━━━━━━━━━━━
**💰 سیستم پول**
/پروف - نمایش پروفایل
• شروع: 1000 ریال
• هر کار: 10-25 ریال

━━━━━━━━━━━━━━━━━━━━━━━━
**🏦 سیستم بانک**
/بانک - واریز، برداشت، سود
• سود: %2 ماهیانه
• محفوظ‌ترین روش ذخیره

━━━━━━━━━━━━━━━━━━━━━━━━
**💸 سیستم دزدی**
/دزدی - سرقت پول
• احتمال موفق: 60%
• محدودیت: 30 دقیقه
• جریمه اگر ناموفق

━━━━━━━━━━━━━━━━━━━━━━━━
**🛍️ فروشگاه**
/فروشگاه - خرید اشیا
• گربه، غذا، آب، کتاب، ...
• برای جمع‌آوری

━━━━━━━━━━━━━━━━━━━━━━━━
**💡 نکات کاربردی**
✓ سریع جواب بدهید = پوینت بیشتر
✓ پول اضافی را بانک کنید
✓ اشیای نادر را جمع کنید
✓ دزدی برای درآمد سریع`;

  await sendMessage(env, chatId, help);
}

async function sendMessage(env, chatId, text, keyboard = null) {
  try {
    const url = `https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`;
    const payload = {
      chat_id: chatId,
      text: text,
      parse_mode: 'Markdown'
    };

    if (keyboard) {
      payload.reply_markup = JSON.parse(keyboard);
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    return await response.json();
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

async function answerCallbackQuery(env, queryId, text) {
  try {
    const url = `https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/answerCallbackQuery`;
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callback_query_id: queryId,
        text: text,
        show_alert: false
      })
    });
  } catch (error) {
    console.error('Error answering callback query:', error);
  }
}

async function deleteMessage(env, chatId, messageId) {
  try {
    const url = `https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/deleteMessage`;
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId
      })
    });
  } catch (error) {
    console.error('Error deleting message:', error);
  }
}

async function saveGroupOwner(env, chatId, userId, username) {
  try {
    const db = env.DB;
    const existing = await db.prepare('SELECT * FROM group_owners WHERE chat_id = ?').bind(chatId).first();
    
    if (!existing) {
      await db.prepare(
        'INSERT INTO group_owners (chat_id, owner_id, owner_username) VALUES (?, ?, ?)'
      ).bind(chatId, userId, username).run();
    }
  } catch (error) {
    console.error('Error saving group owner:', error);
  }
}