sed -i '/@media print {/a\
  .border-zinc-800\\/80, .border-zinc-850\\/60 {\
    border: none !important;\
  }\
  .rounded-2xl, .rounded-3xl {\
    border-radius: 0 !important;\
  }\
  .overflow-hidden {\
    border: none !important;\
    border-radius: 0 !important;\
  }\
' src/index.css
