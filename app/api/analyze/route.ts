import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/app/supabase-client';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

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
Отвечай ТОЛЬКО валидным JSON без дополнительного текста.`;

async function callGemini(model: string, mimeType: string, data: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: SYSTEM_PROMPT },
          { inlineData: { mimeType, data } },
        ],
      }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  const json = await response.json();
  return { status: response.status, json };
}

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();
    if (!image) {
      return NextResponse.json({ error: 'Нет изображения' }, { status: 400 });
    }

    const [header, data] = image.split(',');
    const mimeMatch = header.match(/data:(.*?);/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

    let geminiResult = await callGemini('gemini-1.5-flash', mimeType, data);
    if (geminiResult.status !== 200) {
      geminiResult = await callGemini('gemini-2.0-flash', mimeType, data);
    }

    if (geminiResult.status !== 200) {
      return NextResponse.json({
        error: 'Gemini не ответил',
        debug: geminiResult.json,
      }, { status: 500 });
    }

    const aiText =
      geminiResult.json?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';

    let detectedItems: any[];
    try {
      detectedItems = JSON.parse(aiText);
      if (!Array.isArray(detectedItems)) detectedItems = [detectedItems];
    } catch {
      detectedItems = [];
    }

    const results: any[] = [];
    for (const item of detectedItems) {
      const { data: products } = await supabase
        .from('products')
        .select('*')
        .eq('category', item.category)
        .limit(3);

      results.push({ detected: item, products: products || [] });
    }

    return NextResponse.json({ detectedItems, results });
  } catch (error) {
    console.error('Ошибка:', error);
    return NextResponse.json({ error: 'Ошибка обработки' }, { status: 500 });
  }
}