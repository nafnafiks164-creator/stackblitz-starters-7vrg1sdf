'use client';

import { useState } from 'react';

interface DetectedItem {
  category: string;
  subcategory?: string;
  material?: string;
  color?: string;
  texture?: string;
  style?: string;
  product_type?: string;
  zone?: string;
}

interface Product {
  id: string;
  name: string;
  description?: string;
  category: string;
  price?: number;
  price_unit?: string;
  image_url: string;
  purchase_url?: string;
  material?: string;
  color?: string;
}

interface ResultItem {
  detected: DetectedItem;
  products: Product[];
}

export default function Home() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [error, setError] = useState<string>('');

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      setPreview(URL.createObjectURL(file));
      setResults([]);
      setError('');
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;

    setLoading(true);
    setError('');
    setResults([]);

    try {
      // Конвертируем фото в base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Image = reader.result as string;

        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Image }),
        });

        const data = await response.json();

        if (response.ok) {
          setResults(data.results || []);
        } else {
          setError(data.error || 'Ошибка анализа');
        }

        setLoading(false);
      };
      reader.readAsDataURL(selectedImage);
    } catch (err) {
      setError('Ошибка подключения');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Шапка */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            🏠 Подбор материалов по фото
          </h1>
          <p className="mt-2 text-gray-600">
            Загрузите фото интерьера — мы подберем похожие материалы
          </p>
        </div>
      </header>

      {/* Основной контент */}
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6">
              Загрузите фото вашего интерьера
            </h2>

            {/* Зона загрузки фото */}
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 hover:border-blue-500 transition-colors">
              {preview ? (
                <div className="space-y-4">
                  <img
                    src={preview}
                    alt="Preview"
                    className="max-h-96 mx-auto rounded-lg shadow-md"
                  />
                  <button
                    onClick={() => {
                      setPreview('');
                      setSelectedImage(null);
                      setResults([]);
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    Удалить фото
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer">
                  <div className="space-y-4">
                    <div className="text-6xl">📷</div>
                    <div className="text-gray-600">
                      <span className="text-blue-500 font-semibold">
                        Нажмите для загрузки
                      </span>{' '}
                      или перетащите фото сюда
                    </div>
                    <div className="text-sm text-gray-400">
                      JPG, PNG до 10MB
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Кнопка анализа */}
            {selectedImage && (
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="mt-8 px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
              >
                {loading ? '⏳ Анализируем...' : '🔍 Подобрать материалы'}
              </button>
            )}

            {/* Ошибка */}
            {error && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Результаты подбора */}
        {results.length > 0 && (
          <div className="mt-12 space-y-8">
            <h2 className="text-2xl font-bold text-gray-800">
              🎯 Найденные материалы
            </h2>

            {results.map((result, index) => (
              <div key={index} className="bg-white rounded-xl shadow-lg p-6">
                <div className="mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">
                    {result.detected.category}
                    {result.detected.subcategory &&
                      ` — ${result.detected.subcategory}`}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {result.detected.material &&
                      `Материал: ${result.detected.material} · `}
                    {result.detected.color &&
                      `Цвет: ${result.detected.color} · `}
                    {result.detected.style && `Стиль: ${result.detected.style}`}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {result.products.map((product) => (
                    <div
                      key={product.id}
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-48 object-cover rounded mb-3"
                      />
                      <h4 className="font-semibold text-gray-800 text-sm">
                        {product.name}
                      </h4>
                      {product.price && (
                        <p className="text-blue-600 font-bold mt-2">
                          {product.price} ₽/{product.price_unit}
                        </p>
                      )}
                      {product.purchase_url && product.purchase_url !== '#' && (
                        <a
                          href={product.purchase_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 block text-center bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm"
                        >
                          Подробнее
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Информация о категориях */}
        {results.length === 0 && !loading && (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-6 shadow">
              <div className="text-3xl mb-3">🪵</div>
              <h3 className="font-semibold text-gray-800">
                Напольные покрытия
              </h3>
              <p className="text-sm text-gray-600 mt-2">
                Паркет, ламинат, кварцвинил, плитка
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow">
              <div className="text-3xl mb-3">🧱</div>
              <h3 className="font-semibold text-gray-800">Отделка стен</h3>
              <p className="text-sm text-gray-600 mt-2">
                Обои, краска, штукатурка, панели
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow">
              <div className="text-3xl mb-3">💡</div>
              <h3 className="font-semibold text-gray-800">Освещение</h3>
              <p className="text-sm text-gray-600 mt-2">
                Люстры, светильники, бра
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
