// Illustrations only. These never enter the listings API or the moderation queue.
export const examples = [
  {
    category: 'product', location: 'Naivasha, Nakuru', image: 'hay',
    title: ['Rhodes grass hay', 'Nyasi kavu za Rhodes'],
    rate: ['KSh 320 per bale', 'KSh 320 kwa robota'],
    detail: ['80 covered bales, about 15 kg each. Collect at the farm near Kinungi. Transport quoted separately.',
      'Marobota 80 yaliyohifadhiwa ghalani, takriban kilo 15 kila moja. Chukua shambani karibu na Kinungi. Usafiri unalipiwa kando.'],
  },
  {
    category: 'buyer', location: 'Kangema, Murang’a', image: 'collection',
    title: ['Morning milk collection', 'Ukusanyaji wa maziwa ya asubuhi'],
    rate: ['120 L/day · KSh 52/L', 'Lita 120 kwa siku · KSh 52 kwa lita'],
    detail: ['Drop off 10 litres or more between 6 and 8 am. Collection slips issued daily. Payment every Friday by M-Pesa.',
      'Leta lita 10 au zaidi kati ya saa 12 na saa 2 asubuhi. Pata risiti kila siku na malipo kila Ijumaa kupitia M-Pesa.'],
  },
  {
    category: 'vet', location: 'Githunguri, Kiambu', image: 'vet',
    title: ['Mobile dairy vet visits', 'Daktari wa mifugo shambani'],
    rate: ['From KSh 1,500 per visit', 'Kuanzia KSh 1,500 kwa ziara'],
    detail: ['Herd health checks, udder examinations and calf care within 10 km of town. Lab tests and medicines cost extra.',
      'Ukaguzi wa afya ya ng’ombe, uchunguzi wa viwele na huduma za ndama ndani ya km 10 kutoka mjini. Vipimo na dawa hulipiwa kando.'],
  },
  {
    category: 'product', location: 'Karatina, Nyeri', image: 'napier',
    title: ['Fresh-cut Napier grass', 'Nyasi safi za Napier'],
    rate: ['KSh 180 per 30 kg bundle', 'KSh 180 kwa fungu la kilo 30'],
    detail: ['Cut to order each morning. Minimum five bundles. Local delivery available for orders of 20 bundles or more.',
      'Hukatwa kila asubuhi kulingana na oda. Agiza angalau mafungu matano. Usafiri wa karibu unapatikana kwa mafungu 20 au zaidi.'],
  },
  {
    category: 'service', location: 'Eldoret, Uasin Gishu', image: 'equipment',
    title: ['Milking machine servicing', 'Matengenezo ya mashine za kukamua'],
    rate: ['KSh 2,500 per machine', 'KSh 2,500 kwa mashine'],
    detail: ['On-farm servicing for portable milking machines. Includes vacuum and pulsator checks. Spare parts priced separately.',
      'Huduma shambani kwa mashine za kukamua zinazohamishika. Ukaguzi wa mfumo wa kuvuta hewa na pulsator umejumuishwa. Vipuri hulipiwa kando.'],
  },
  {
    category: 'buyer', location: 'Litein, Kericho', image: 'milk',
    title: ['Evening milk for yoghurt production', 'Maziwa ya jioni kwa kutengeneza mtindi'],
    rate: ['60 L/day · KSh 55/L', 'Lita 60 kwa siku · KSh 55 kwa lita'],
    detail: ['Deliver to the cooling centre from 4 to 6 pm, Monday to Saturday. Payment every two weeks for accepted milk.',
      'Leta maziwa kituoni kati ya saa 10 na saa 12 jioni, Jumatatu hadi Jumamosi. Malipo kila baada ya wiki mbili kwa maziwa yaliyokubaliwa.'],
  },
] as const;
