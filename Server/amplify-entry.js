// Amplify Hosting's compute filesystem is read-only except for /tmp.
process.env.FONT_DATA_PATH ||= "/tmp/wtf-fonts2.csv";
await import("./index.js");
