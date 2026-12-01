#!/usr/bin/env python3
"""Rigenera web/vendor/icons.json dalle icone Lucide (licenza ISC).

  npm install lucide-static
  python tools/mkicons.py node_modules/lucide-static/icons
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'web', 'vendor', 'icons.json')

# tipo di attivita' del gioco -> icona
BUSINESS = dict(
    fastfoodrestaurant='utensils', coffeeshop='coffee', fruitandvegetablestore='apple', giftshop='gift',
    hairdresser='scissors', gym='dumbbell', clothingstore='shirt', florist='flower-2', webdevelopmentagency='code',
    nightclub='music', bookstore='book-open', graphicdesigner='pen-tool', liquorstore='wine', supermarket='shopping-cart',
    lawfirm='scale', electronicsstore='smartphone', jewelrystore='gem', travelagency='plane', cinema='film',
    theater='drama', factory='factory', warehouse='warehouse', headquarters='building-2',
    eventplanningagency='calendar-days', appliancestore='washing-machine', cardealership='car', furniturestore='sofa',
    wholesalestore='package', gasstation='fuel', importexport='ship', recruitmentagency='user-search',
    privatedriverservice='car-front', interiorinstallationfirm='drill', marketingagency='megaphone', irs='receipt-text',
    bank='landmark', truckgarage='truck', casino='dices', officesupplystore='paperclip', hospital='hospital',
    movingservice='boxes', clinic='stethoscope', school='school')
INTERFACE = ['search', 'upload', 'users', 'layers', 'map-pin', 'building', 'store', 'palette', 'rotate-ccw', 'eye']


def inner(folder, name):
    svg = open(os.path.join(folder, name + '.svg'), encoding='utf-8').read()
    return ' '.join(re.search(r'<svg[^>]*>(.*)</svg>', svg, re.S).group(1).split())


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    names = sorted(set(BUSINESS.values()) | set(INTERFACE))
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(dict(biz=BUSINESS, svg={n: inner(sys.argv[1], n) for n in names}), f, separators=(',', ':'))
    print(len(names), 'icone ->', OUT)
