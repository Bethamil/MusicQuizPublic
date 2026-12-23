// npm run controle [pakket]: een quiz met de hand nakijken. Zelfde afgeschermde stand als de demo, op een eigen poort.
process.env.DEMO = '1';
process.env.DEMO_PORT ??= '2005';
process.env.CONTROLE = process.argv[2]?.replace(/^.*\//, '').replace(/\.js$/, '') || '1';
await import('../server/index.js');
