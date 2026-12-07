// Ionic's shared style, plus Angular's template parser for component .html files:
// the plain HTML parser does not understand @if/@for blocks and leaves them unindented.
const ionic = require('@ionic/prettier-config');

module.exports = {
  ...ionic,
  overrides: [...ionic.overrides, { files: '*.html', options: { parser: 'angular' } }],
};
