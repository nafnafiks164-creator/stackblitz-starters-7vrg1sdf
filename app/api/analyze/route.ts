import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/app/supabase-client';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

const SYSTEM_PROMPT = `Ты — эксперт по дизайну интерьеров и подбору отделочных материалов. 
Проанализируй загруженное фото интерьера и определи все видимые материалы и предметы из следующих категорий:

1. Обои
2. Краска
3. Штукатурка
4. Панели на стену (укажи: готовые или под заказ)
5. Молдинги
6. Напольные покрытия (укажи тип: ламинат, кварцвинил, паркет или плитка)
7. Сантехника
8. Двери
9. Освещение (укажи тип: общее, точечное или декоративное)
10. Мебель (укажи: готовая или под заказ)
11. Декор (ковры, постельное белье, цветы и другое)

Для каждого найденного объекта верни JSON в формате:
{
  "category": "название категории из списка",
  "subcategory": "уточнение",
  "material": "основной материал",
  "color": "цвет и оттенок",
  "texture": "поверхность",
  "style": "стиль",
  "product_type": "готовое или под заказ (только для панелей и мебели, иначе null)",
  "zone": "где расположен"
}

Если в фото есть несколько объектов одной категории — верни массив.
Если категория не найдена — не включай её.
Отвечай ТОЛЬКО валидным JSON, без дополнительного текста.`;

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();

    if (!image) {
      return NextResponse.json({ error: 'Нет изображения' }, { status: 400 });
    }

    // 1. Отправляем фото в Gemini
    const geminiResponse = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: SYSTEM_PROMPT },
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: image.split(',')[1], // убираем префикс data:image/jpeg;base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    const geminiData = await geminiResponse.json();
    const aiText =
      geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '[]';

    let detectedItems;
    try {
      detectedItems = JSON.parse(aiText);
      if (!Array.isArray(detectedItems)) {
        detectedItems = [detectedItems];
      }
    } catch {
      detectedItems = [];
    }

    // 2. Ищем товары в Supabase по каждой категории
    const results: any[] = [];

    for (const item of detectedItems) {
      const { data: products, error } = await supabase
        .from('products')
        .select('*')
        .eq('category', item.category)
        .eq('is_active', true)
        .limit(3);

      if (!error && products) {
        results.push({
          detected: item,
          products: products,
        });
      }
    }

    return NextResponse.json({ detectedItems, results });
  } catch (error) {
    console.error('Ошибка:', error);
    return NextResponse.json({ error: 'Ошибка обработки' }, { status: 500 });
  }
}
