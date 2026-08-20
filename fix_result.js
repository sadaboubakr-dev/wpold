import fs from 'fs';

let content = fs.readFileSync('src/components/Dashboard.tsx', 'utf8');

let parts = content.split("t('dashboard.resultHT')");
if (parts.length === 2) {
    let rightPart = parts[1];
    
    // Replace the first occurrence of the number classes
    rightPart = rightPart.replace(
        '<div className={`text-2xl font-black font-mono tracking-tight text-zinc-900 dark:text-white`}>\n              {rawResult?.toLocaleString()} <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">DA</span>\n            </div>',
        '<div className={`text-2xl font-black font-mono tracking-tight text-[#686A6C] dark:text-[#686A6C]`}>\n              {rawResult?.toLocaleString()} <span className="text-xs font-semibold text-[#686A6C]/70 dark:text-[#686A6C]/70">DA</span>\n            </div>'
    );
    
    content = parts[0] + "t('dashboard.resultHT')" + rightPart;
    fs.writeFileSync('src/components/Dashboard.tsx', content);
    console.log('UPDATED RESULT HT NUMBER TO NARDO GREY COLOR');
} else {
    console.log('COULD NOT FIND RESULT HT MARKER');
}
