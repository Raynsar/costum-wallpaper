/* Anjing pixel monokrom — dipakai wallpaper monitor & PNG laptop.
   Peta 18×14 piksel:
     '#' garis (warna --text)   '.' isi (warna --surface)
     'e' mata (bisa kedip)      'a' ekor posisi A   'b' ekor posisi B (buat kibas) */
(function () {
  'use strict';

  var MAP = [
    '     ####         ',
    '    #....##       ',
    '   #.....###      ',
    '   #.e...###      ',
    '####.....###      ',
    '##.......###      ',
    '  ##........#    a',
    '    ##......#   a ',
    '     #.......#  ab',
    '     #........##b ',
    '     #.........#  ',
    '     #.#.......#  ',
    '    ##.#.......#  ',
    '    ############  '
  ];

  // bola pixel buat nemenin si anjing ('#' garis, '.' isi, 'e' kilap)
  var BALL = [
    '  ####  ',
    ' #....# ',
    '#.ee...#',
    '#.e....#',
    '#......#',
    '#......#',
    ' #....# ',
    '  ####  '
  ];

  function render(target, opts) {
    var px = (opts && opts.px) || 4;
    var map = (opts && opts.map) || MAP;
    var w = map[0].length;
    var h = map.length;
    var line = [], fill = [], eye = [], tailA = [], tailB = [];

    function rect(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }

    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var c = map[y].charAt(x);
        if (c === '#') line.push(rect(x, y));
        else if (c === '.') fill.push(rect(x, y));
        else if (c === 'e') { fill.push(rect(x, y)); eye.push(rect(x, y)); }
        else if (c === 'a') tailA.push(rect(x, y));
        else if (c === 'b') tailB.push(rect(x, y));
      }
    }

    target.innerHTML =
      '<svg width="' + w * px + '" height="' + h * px + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<g class="px-f">' + fill.join('') + '</g>' +
      '<g class="px-l">' + line.join('') + '</g>' +
      '<g class="px-l eye">' + eye.join('') + '</g>' +
      '<g class="px-l tailA">' + tailA.join('') + '</g>' +
      '<g class="px-l tailB">' + tailB.join('') + '</g>' +
      '</svg>';
  }

  window.PixelDog = { render: render, width: MAP[0].length, height: MAP.length, BALL: BALL };
})();
