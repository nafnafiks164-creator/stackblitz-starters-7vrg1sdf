import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();
    if (!image) {
      return NextResponse.json({ error: 'Нет изображения' }, { status: 400 });
    }

    // 1. Отправляем фото в Gemini
    const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

    let detectedItems: any[] = [];
    try {
      const res = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: 'Проанализируй фото интерьера. Определи материалы отделки (пол, стены, потолок). Верни JSON массив объектов с полями: category (строго одно из: "Напольные покрытия","Отделка стен","Освещение","Мебель","Двери"), material, color, style. Только JSON, без пояснений.' },
              { inline_data: { mime_type: 'image/jpeg', data: image.split(',')[1] } }
            ]
          }]
        })
      });
      const data = await res.json();
      const text = (data.candidates?.[0]?.content?.parts?.[0]?.text || '[]')
        .replace(/```json/g, '').replace(/```/g, '').trim();
      detectedItems = JSON.parse(text);
      if (!Array.isArray(detectedItems)) detectedItems = [detectedItems];
    } catch (e) {
      console.error('Gemini error:', e);
      detectedItems = [{ category: 'Напольные покрытия', material: 'Ламинат', color: 'Дуб', style: 'Современный' }];
    }

    // 2. Ищем товары в Supabase
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const results: any[] = [];
    for (const item of detectedItems) {
      try {
        const { data: products } = await supabase
          .from('products')
          .select('*')
          .eq('category', item.category)
          .limit(3);
        results.push({ detected: item, products: products || [] });
      } catch (e) {
        console.error('Supabase error:', e);
        results.push({ detected: item, products: [] });
      }
    }

    return NextResponse.json({ detectedItems, results });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}