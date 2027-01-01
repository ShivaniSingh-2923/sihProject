export const CRISIS_CONTACTS = [
  {
    name: 'Emergency',
    number: '112',
    href: 'tel:112'
  },
  {
    name: 'Tele-MANAS mental health support',
    number: '14416',
    href: 'tel:14416'
  },
  {
    name: 'Tele-MANAS toll-free alternative',
    number: '1-800-891-4416',
    href: 'tel:18008914416'
  },
  {
    name: "Women's Helpline",
    number: '181',
    href: 'tel:181'
  },
  {
    name: 'Child Helpline',
    number: '1098',
    href: 'tel:1098'
  }
];

export const formatCrisisContacts = () =>
  CRISIS_CONTACTS.map(({ name, number }) => `${name}: ${number}`).join('; ');
