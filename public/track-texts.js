/** Everything the customer reads, by the language chosen for the job.
 * @type {Record<string, {
 *   invite: string, title: string, booked: string, headline: Record<string, string>, steps: Record<string, string>,
 *   pickup: string, delivery: string, when: string, crew: string, vehicle: string, truck: string, call: string,
 *   updated: (time: string) => string, notFound: string, offline: string }>} */
export const TEXTS = {
  fi: {
    invite: 'Seuraa muuttoasi täällä:',
    title: 'Muuton seuranta',
    booked: 'Muuttosi on varattu',
    headline: {
      on_the_way: 'Olemme matkalla noutopaikalle', loading: 'Lastaamme tavaroitasi', in_transit: 'Tavarasi ovat matkalla',
      unloading: 'Puramme kuormaa', completed: 'Muutto on valmis',
    },
    steps: { on_the_way: 'Matkalla noutoon', loading: 'Lastaus', in_transit: 'Matkalla perille', unloading: 'Purku', completed: 'Valmis' },
    pickup: 'Nouto', delivery: 'Toimitus', when: 'Ajankohta', crew: 'Muuttajat', vehicle: 'Auto', truck: 'Muuttoauto', call: 'Soita meille',
    updated: (time) => `Auton sijainti päivitetty klo ${time}`,
    notFound: 'Tätä seurantalinkkiä ei löydy. Tarkista linkki tai ota meihin yhteyttä.',
    offline: 'Yhteys katkesi. Yritämme uudelleen.',
  },
  sv: {
    invite: 'Följ din flytt här:',
    title: 'Följ din flytt',
    booked: 'Din flytt är bokad',
    headline: {
      on_the_way: 'Vi är på väg till hämtningen', loading: 'Vi lastar dina saker', in_transit: 'Dina saker är på väg',
      unloading: 'Vi lastar av', completed: 'Flytten är klar',
    },
    steps: { on_the_way: 'På väg till hämtning', loading: 'Lastning', in_transit: 'På väg till leverans', unloading: 'Avlastning', completed: 'Klart' },
    pickup: 'Hämtning', delivery: 'Leverans', when: 'Tid', crew: 'Flyttare', vehicle: 'Bil', truck: 'Flyttbilen', call: 'Ring oss',
    updated: (time) => `Bilens position uppdaterad kl. ${time}`,
    notFound: 'Den här länken hittades inte. Kontrollera länken eller kontakta oss.',
    offline: 'Anslutningen bröts. Vi försöker igen.',
  },
  en: {
    invite: 'Follow your move here:',
    title: 'Track your move',
    booked: 'Your move is booked',
    headline: {
      on_the_way: 'We are on our way to the pickup', loading: 'We are loading your things', in_transit: 'Your things are on the way',
      unloading: 'We are unloading', completed: 'Your move is complete',
    },
    steps: { on_the_way: 'On the way to pickup', loading: 'Loading', in_transit: 'On the way to delivery', unloading: 'Unloading', completed: 'Complete' },
    pickup: 'Pickup', delivery: 'Delivery', when: 'When', crew: 'Movers', vehicle: 'Vehicle', truck: 'Moving truck', call: 'Call us',
    updated: (time) => `Truck position updated at ${time}`,
    notFound: 'This tracking link was not found. Check the link or contact us.',
    offline: 'Connection lost. Trying again.',
  },
  uk: {
    invite: 'Стежте за своїм переїздом тут:',
    title: 'Відстеження переїзду',
    booked: 'Ваш переїзд заброньовано',
    headline: {
      on_the_way: 'Ми їдемо до місця завантаження', loading: 'Ми завантажуємо ваші речі', in_transit: 'Ваші речі в дорозі',
      unloading: 'Ми розвантажуємо речі', completed: 'Переїзд завершено',
    },
    steps: { on_the_way: 'Їдемо до вас', loading: 'Завантаження', in_transit: 'Їдемо за новою адресою', unloading: 'Розвантаження', completed: 'Завершено' },
    pickup: 'Звідки', delivery: 'Куди', when: 'Коли', crew: 'Вантажники', vehicle: 'Автомобіль', truck: 'Вантажівка', call: 'Зателефонувати',
    updated: (time) => `Розташування авто оновлено о ${time}`,
    notFound: 'Це посилання не знайдено. Перевірте його або зв’яжіться з нами.',
    offline: 'З’єднання втрачено. Пробуємо ще раз.',
  },
};
