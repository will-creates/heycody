/* =====================================================================
   EDIT HERE. To add a piece, copy one whole { ... } block.
   `product` is the real product or brand name.
   The first four show in the opening. Any after that join the stack
   and slide into view as people keep scrolling.

   TO CHANGE A PICTURE: put your file in the img folder, then either give
   it the same name as the old one, or write its new name on the image line.
   Work pictures are tall, 3:4. Around 1200 x 1600 is plenty. Keep each file
   under about 400 KB (.webp or .jpg) so the page stays quick.
   ===================================================================== */
window.LOREBORN = {
  /* The line drawings that take turns behind the headline: helmet, headphones, umbrella, watch. */
  outlines: ['helmet', 'headphones', 'umbrella', 'watch'],

  work: [
    {
      product: 'Cleto Reyes', genre: 'Fight drama',
      why: 'Gloves sell impact, so I showed what impact does.',
      note: 'Concept',                                 // delete this line for paid work
      image: 'img/gloves.webp', alt: 'Red Cleto Reyes gloves standing in smoke, edged with warm light',
      wire: '',                                        // umbrella, headphones, watch, or leave empty
      vimeo: '1256002124', linkText: 'Watch the film', // the number at the end of the Vimeo link
    },
    {
      product: 'Umbrella', genre: 'Disaster film',
      why: 'It makes one dry place, so I flooded the city.',
      note: 'Concept',                                 // delete this line for paid work
      image: 'img/umbrella.webp', alt: 'A person under a yellow umbrella, standing in the only dry circle of a flooded street',
      wire: 'umbrella',
    },
    {
      product: 'Headphones', genre: 'Noir',
      why: 'They sell silence, so I made silence illegal.',
      note: 'Concept',                                 // delete this line for paid work
      image: 'img/headphones.webp', alt: 'Headphones on a dark desk, striped by light through blinds, with a figure waiting outside',
      wire: 'headphones',
    },
    {
      product: 'Wristwatch', genre: 'Heist film',
      why: 'A heist is all timing, so I locked it in the vault.',
      note: 'Concept',                                 // delete this line for paid work
      image: 'img/watch.webp', alt: 'A steel watch on a plinth in a bank vault, crossed by red alarm beams, as a thief comes down on a wire',
      wire: 'watch',
    },
  ],

  /* The pictures that circle the headline further down.
     `wide: true` for a landscape picture. `focus` is the part to keep in view (across, down). */
  carousel: [
    { tag: 'Shows what it does', image: 'img/cleto-xray.webp',     focus: '40% 45%', wide: true },
    { tag: 'Easy to remember', image: 'img/umbrella.webp',       focus: '50% 60%' },
    { tag: 'Stops the scroll', image: 'img/cleto-faceoff.webp',  focus: '50% 40%', wide: true },
    { tag: 'Makes them want it', image: 'img/watch.webp',          focus: '50% 60%' },
    { tag: 'Looks like nobody else', image: 'img/headphones.webp',     focus: '50% 60%' },
    { tag: 'Worth sending to a friend', image: 'img/cleto-knockout.webp', focus: '40% 50%', wide: true },
  ],
};
