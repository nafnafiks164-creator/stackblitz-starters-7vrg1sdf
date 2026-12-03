import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  return NextResponse.json({
    detectedItems: [
      { category: 'Напольные покрытия', material: 'Ламинат', color: 'Дуб' }
    ],
    results: [
      {
        detected: { category: 'Напольные покрытия', material: 'Ламинат', color: 'Дуб' },
        products: [
          {
            id: '1',
            name: 'Дуб светлый патина (Quick-Step)',
            description: 'Ламинат Capture, класс 32',
            category: 'Напольные покрытия',
            price: 2500,
            price_unit: 'м²',
            image_url: 'https://placehold.co/400x300?text=SIG4748',
            purchase_url: 'https://www.quick-step.ru/catalog/',
            material: 'Ламинат',
            color: 'Светло-бежевый'
          },
          {
            id: '2',
            name: 'Дуб бежевый лакированный',
            description: 'Ламинат Capture, класс 32',
            category: 'Напольные покрытия',
            price: 2700,
            price_unit: 'м²',
            image_url: 'https://placehold.co/400x300?text=SIG4750',
            purchase_url: 'https://www.quick-step.ru/catalog/',
            material: 'Ламинат',
            color: 'Бежевый'
          }
        ]
      }
    ]
  });
}