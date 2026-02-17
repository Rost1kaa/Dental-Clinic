export type PatientStory = {
  id: string;
  name: string;
  text_ka: string;
  text_en: string;
  rating: 1 | 2 | 3 | 4 | 5;
};

export const patientStories: PatientStory[] = [
  {
    id: 'tamuna-g',
    name: 'Tamuna G.',
    text_ka:
      'იმპლანტაციის პროცესში ექიმმა ყველაფერი წინასწარ ამიხსნა. შედეგით ძალიან კმაყოფილი ვარ.',
    text_en:
      'During implant treatment, the doctor explained every step in advance. I am very happy with the result.',
    rating: 5,
  },
  {
    id: 'luka-m',
    name: 'Luka M.',
    text_ka:
      'მწვავე ტკივილით მივედი და იმავე დღეს მივიღე დახმარება. გუნდი ძალიან ყურადღებიანი იყო.',
    text_en:
      'I arrived with severe pain and got help the same day. The team was very attentive.',
    rating: 5,
  },
  {
    id: 'sophio-k',
    name: 'Sophio K.',
    text_ka:
      'პროფესიული წმენდა სწრაფად და კომფორტულად ჩატარდა. კლინიკა სუფთა და მშვიდ გარემოშია.',
    text_en:
      'Professional cleaning was quick and comfortable. The clinic is clean and calm.',
    rating: 5,
  },
  {
    id: 'giorgi-b',
    name: 'Giorgi B.',
    text_ka:
      'ბავშვის ვიზიტი მშვიდად ჩაიარა. ექიმის კომუნიკაცია ბავშვთან ნამდვილად დასაფასებელია.',
    text_en:
      "My child's appointment went smoothly. The doctor's communication with children is excellent.",
    rating: 5,
  },
  {
    id: 'nino-p',
    name: 'Nino P.',
    text_ka:
      'ფასები გამჭვირვალეა და ზუსტად ვიცოდი რას გადავიხდიდი. რეკომენდაციას ვუწევ.',
    text_en:
      'Pricing is transparent and I knew exactly what I would pay. I highly recommend this clinic.',
    rating: 5,
  },
];
