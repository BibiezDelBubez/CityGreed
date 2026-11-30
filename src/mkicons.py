import json,re,os
D='/home/claude/vendor/node_modules/lucide-static/icons/'
biz=dict(fastfoodrestaurant='utensils',coffeeshop='coffee',fruitandvegetablestore='apple',giftshop='gift',hairdresser='scissors',gym='dumbbell',clothingstore='shirt',florist='flower-2',webdevelopmentagency='code',nightclub='music',bookstore='book-open',graphicdesigner='pen-tool',liquorstore='wine',supermarket='shopping-cart',lawfirm='scale',electronicsstore='smartphone',jewelrystore='gem',travelagency='plane',cinema='film',theater='drama',factory='factory',warehouse='warehouse',headquarters='building-2',eventplanningagency='calendar-days',appliancestore='washing-machine',cardealership='car',furniturestore='sofa',wholesalestore='package',gasstation='fuel',importexport='ship',recruitmentagency='user-search',privatedriverservice='car-front',interiorinstallationfirm='drill',marketingagency='megaphone',irs='receipt-text',bank='landmark',truckgarage='truck',casino='dices',officesupplystore='paperclip',hospital='hospital',movingservice='boxes',clinic='stethoscope',school='school')
ui=['upload','users','layers','map-pin','building','store','palette','rotate-ccw','eye']
names=set(biz.values())|set(ui)
def inner(n): return ' '.join(re.search(r'<svg[^>]*>(.*)</svg>',open(D+n+'.svg').read(),re.S).group(1).split())
json.dump(dict(biz=biz,svg={n:inner(n) for n in sorted(names)}),open('vendor/icons.json','w'),separators=(',',':'))
print(len(names),'icone')
