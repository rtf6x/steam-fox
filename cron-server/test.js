var line1 = [

  [
    "Jul 20 2019 20: +0",
    722.297,
    "1"
  ],
  [
    "Aug 14 2019 20: +0",
    2.256,
    "1"
  ]

];
var price = line1;
var item = {
  appId: 'test',
  name: 'test',
};

console.log('Elements:', price.length);

const pricesObject = {
  avg: price.reduce((sum, a) => sum + a[1], 0) / price.length,
};
if (price.length > 100) {
  price = price.slice(price.length - 100);
}
// const min = Math.min(...price.map(i => i[1]));
// price = price.filter((item) => {
//   return item[1] < min * 2;
// });
price.sort(function (a, b) {
  return b[1] - a[1];
});
pricesObject.min = Math.floor(Math.min(...price.map(i => i[1])) * 100);
pricesObject.max = Math.floor(Math.max(...price.map(i => i[1])) * 100);
pricesObject.mean = Math.floor(price[Math.floor(price.length / 2)][1] * 100);
price = pricesObject.mean;
console.log('PRICE', pricesObject);
console.log(`Updating price for item [${item.appId}] [${item.name}]: [${price / 100}]`);

