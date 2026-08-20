import fs from 'fs';

let content = fs.readFileSync('src/components/SaaSPlans.tsx', 'utf8');

// The main wrapper padding
content = content.replace(
    '<div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">',
    '<div className="p-3 sm:p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 animate-fade-in">'
);

// Make the top header wrap text better on mobile
content = content.replace(
    'className="text-3xl md:text-4xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"',
    'className="text-2xl sm:text-3xl md:text-4xl font-black text-[#686A6C] dark:text-[#686A6C] tracking-tight"'
);

// Reduce spacing in Active subscription block on mobile
content = content.replace(
    '<div className="p-6 md:p-8 rounded-[2rem] bg-white/70 dark:bg-zinc-900/50 backdrop-blur-3xl shadow-xl border border-white dark:border-white/5 relative overflow-hidden">',
    '<div className="p-4 sm:p-6 md:p-8 rounded-2xl md:rounded-[2rem] bg-white/70 dark:bg-zinc-900/50 backdrop-blur-3xl shadow-xl border border-white dark:border-white/5 relative overflow-hidden">'
);

// The grid for active subscription quotas
content = content.replace(
    '<div className="lg:col-span-8">',
    '<div className="lg:col-span-8 w-full mt-4 lg:mt-0">'
);
content = content.replace(
    '<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">',
    '<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">'
);

// Fix pricing cards container for mobile
content = content.replace(
    '<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">',
    '<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6 items-stretch">'
);

fs.writeFileSync('src/components/SaaSPlans.tsx', content);
console.log('Improved mobile responsiveness');
