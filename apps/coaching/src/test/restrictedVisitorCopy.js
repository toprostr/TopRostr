export const restrictedVisitorCopy = new RegExp([
  '1' + ':1',
  '1' + '-on-1',
  'one' + '-on-one',
  'one' + ' on one',
  'coach' + 'ing',
].join('|'), 'i')
