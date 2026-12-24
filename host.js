// Реплики ведущего у барабана. idle: барабан ждёт, spin: крутится, done: выпало задание бара, toy: участник покрутил для себя.
{
  const L = {
    ru: {
      idle: ["Вращайте барабан!", "Уважаемые знатоки пенного, прошу к барабану!", "Барабан смазан, чача охлаждена. Начинаем!", "Кто принёс мне в подарок огурцы? Поставьте рядом с чачей.", "Усы поправил, свитер надел. Готов.", "Играем до двенадцатого бара или до первой шаурмы.", "Передаю привет маме, папе и бармену!", "Можете взять деньги, можете взять приз. Но приз выпили.", "Буквы сегодня не угадываем, угадываем дорогу.", "В чёрном ящике штопор. Но это уже другая передача.", "Есть желающие назвать бармена целиком?", "Прошу тишины в студии! И орешков.", "Сектор «Банкрот» убрали: после пятого бара он наступает сам."],
      spin: ["Крутится! Держите чачу.", "Пошёл, родимый!", "Не дышим на барабан, он тоже захмелеет.", "Барабан вертится, голова пока нет.", "Внимание, стрелка думает за вас.", "Ставлю усы, что выпадет весёлое.", "Барабанная дробь! Кто стучит по столу, тот молодец."],
      done: ["Есть такое задание!", "Задание в студию!", "Откройте! А, оно уже открыто.", "Прекрасный выбор. Не ваш, но прекрасный.", "Аплодисменты барабану, соболезнования игрокам.", "Рекламная пауза отменяется, выполняем.", "Помощь зала разрешена. Помощь чачи тоже.", "Кто не справится, получит приз: ноль пять в рюмке."],
      toy: ["Это была репетиция. Но крутите вы красиво!", "Выпало, да не взаправду!", "Засчитал бы, но барабан ведущего главнее.", "Какая рука! Вам бы в телевизор.", "Тренируйтесь, до финала ещё далеко.", "Приз за красоту вращения: ничего.", "Барабан запомнил ваши пальцы."],
    },
    en: {
      idle: ["Spin the wheel!", "Dear experts in foam, please approach the wheel!", "The wheel is oiled, the chacha is chilled. Let’s begin!", "Who brought me pickles as a gift? Put them next to the chacha.", "Moustache combed, sweater on. Ready.", "We play until bar twelve or the first shawarma.", "Say hi to your mum, your dad and the bartender!", "You can take the money or the prize. But someone drank the prize.", "No guessing letters today, just the way to the next bar.", "There’s a corkscrew in the black box. Wrong show, though.", "Would anyone like to solve the whole bartender?", "Silence in the studio, please! And some peanuts.", "We removed the Bankrupt sector: after bar five it happens by itself."],
      spin: ["It’s spinning! Hold the chacha.", "Off she goes!", "Don’t breathe on the wheel, it’ll get tipsy too.", "The wheel is spinning, your head isn’t yet.", "Attention, the arrow is thinking for you.", "I bet my moustache it’s a fun one.", "Drum roll! Points to whoever is banging the table."],
      done: ["We have a challenge!", "Bring the challenge into the studio!", "Open it! Oh, it’s already open.", "A wonderful choice. Not yours, but wonderful.", "Applause for the wheel, condolences to the players.", "No commercial break, get to work.", "You may ask the audience. You may also ask the chacha.", "Whoever fails wins a prize, served in a shot glass."],
      toy: ["That was a rehearsal. Beautiful spin, though!", "It landed, but not for real!", "I’d count it, but the host’s wheel outranks yours.", "What an arm! You belong on television.", "Keep practising, the final is far away.", "The prize for the most elegant spin: nothing.", "The wheel will remember your fingers."],
    },
    ka: {
      idle: ["დაატრიალეთ ბორბალი!", "ქაფის ძვირფასო მცოდნეებო, გთხოვთ ბორბალთან!", "ბორბალი გაპოხილია, ჭაჭა გაციებულია. ვიწყებთ!", "ვინ მომიტანა საჩუქრად კიტრის მწნილი? ჭაჭის გვერდით დადეთ.", "ულვაში დავივარცხნე, სვიტრი ჩავიცვი. მზად ვარ.", "ვთამაშობთ მეთორმეტე ბარამდე ან პირველ შაურმამდე.", "მოკითხვა დედას, მამას და ბარმენს!", "შეგიძლიათ აიღოთ ფული ან პრიზი. ოღონდ პრიზი დალიეს.", "დღეს ასოებს არ ვხვდებით, გზას ვხვდებით.", "სიჩუმე სტუდიაში! და ცოტა მიწისთხილი.", "სექტორი „გაკოტრება“ მოვხსენით: მეხუთე ბარის შემდეგ თავისით დგება."],
      spin: ["ტრიალებს! ჭაჭა დაიჭირეთ.", "წავიდა!", "ბორბალს ნუ შეასუნთქებთ, ისიც დათვრება.", "ბორბალი ტრიალებს, თავი ჯერ არა.", "ყურადღება, ისარი თქვენ მაგივრად ფიქრობს.", "ულვაშს ვდებ, რომ მხიარული ამოვა."],
      done: ["არის ასეთი დავალება!", "დავალება სტუდიაში!", "გახსენით! აჰა, უკვე ღიაა.", "შესანიშნავი არჩევანია. თქვენი არა, მაგრამ შესანიშნავი.", "ტაში ბორბალს, თანაგრძნობა მოთამაშეებს.", "რეკლამა არ იქნება, ასრულებთ.", "დარბაზის დახმარება ნებადართულია. ჭაჭისაც.", "ვინც ვერ შეძლებს, პრიზს მიიღებს: ჭიქით."],
      toy: ["ეს რეპეტიცია იყო. მაგრამ ლამაზად ატრიალებთ!", "ამოვიდა, მაგრამ არა ნამდვილად!", "ჩაგითვლიდით, მაგრამ წამყვანის ბორბალი მთავარია.", "რა ხელია! ტელევიზორში გელოდებიან.", "ივარჯიშეთ, ფინალი ჯერ შორსაა.", "პრიზი ყველაზე ლამაზი დატრიალებისთვის: არაფერი.", "ბორბალი თქვენს თითებს დაიმახსოვრებს."],
    },
  };
  let mode = "", n = 0;
  // новая реплика только вместе с барабаном: пошёл, остановился, ждёт следующего бара; подряд одна и та же не выпадает
  window.Host = {
    line(m) { if (m !== mode) { mode = m; this.next(); } const a = L[T.lang][m]; return a[n % a.length]; },
    next() { n += 1 + Math.floor(Math.random() * 5); },
    LINES: L,
  };
}
