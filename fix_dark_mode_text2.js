import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

// The banner wrapper:
// className="relative rounded-2xl overflow-hidden p-6 sm:p-8 backdrop-blur-xl border transition-all duration-300 text-white"
const target1 = `className="relative rounded-2xl overflow-hidden p-6 sm:p-8 backdrop-blur-xl border transition-all duration-300 text-white"`;
const replacement1 = `className="relative rounded-2xl overflow-hidden p-6 sm:p-8 backdrop-blur-xl border transition-all duration-300 text-zinc-900 dark:text-zinc-300"`; // Wait, if I change it to dark:text-zinc-300, the user said "changer la couleur du texte blanc dans dark mode". What color do they want? Just "change the color of the white text in dark mode". Since they didn't specify the color, maybe gray/zinc-300 or zinc-400? Let's use dark:text-zinc-200.

// But wait, there are multiple "text-white" instances inside the banner:
// <p className="text-sm text-white mt-1 leading-relaxed font-medium">
// <span className="block text-[9px] text-white font-black uppercase tracking-widest">NIF</span>
// <span className="text-xs font-mono font-bold text-white block truncate">

content = content.replace(target1, `className="relative rounded-2xl overflow-hidden p-6 sm:p-8 backdrop-blur-xl border transition-all duration-300 text-white dark:text-zinc-300"`);

content = content.replace(
  `<p className="text-sm text-white mt-1 leading-relaxed font-medium">`,
  `<p className="text-sm text-white dark:text-zinc-300 mt-1 leading-relaxed font-medium">`
);

// We need to globally replace `text-white block truncate` inside the banner with `text-white dark:text-zinc-200 block truncate` ?
// And `text-white font-black uppercase tracking-widest` to `text-white dark:text-zinc-300 font-black uppercase tracking-widest`

const targetLabel = `text-white font-black uppercase tracking-widest`;
const replacementLabel = `text-white dark:text-zinc-300 font-black uppercase tracking-widest`;
content = content.replaceAll(targetLabel, replacementLabel);

const targetValue = `text-white block truncate`;
const replacementValue = `text-white dark:text-zinc-100 block truncate`;
content = content.replaceAll(targetValue, replacementValue);

// Also the pills:
// `bg-white/20 backdrop-blur-md text-white rounded-lg`
content = content.replaceAll(`bg-white/20 backdrop-blur-md text-white rounded-lg`, `bg-white/20 backdrop-blur-md text-white dark:text-zinc-200 rounded-lg`);

fs.writeFileSync('src/components/Dashboard.tsx', content);
console.log('REPLACEMENT SUCCESS');
