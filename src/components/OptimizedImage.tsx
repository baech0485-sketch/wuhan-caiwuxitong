'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Eye, EyeOff, Download, Maximize2, X, Loader2, ImageIcon } from 'lucide-react';

interface OptimizedImageProps {
  src?: string;
  alt: string;
  type: 'payment' | 'chat';
  className?: string;
  showToggle?: boolean;
  lazy?: boolean;
  maxThumbnailSize?: number;
  compressionQuality?: number;
}

// 图片缓存系统
const imageCache = new Map<string, string>();
const compressionCache = new Map<string, string>();

export default function OptimizedImage({ 
  src, 
  alt, 
  type, 
  className = '', 
  showToggle = true,
  lazy = true,
  maxThumbnailSize = 200,
  compressionQuality = 0.8
}: OptimizedImageProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [thumbnailSrc, setThumbnailSrc] = useState<string | null>(null);
  const [isInView, setIsInView] = useState(!lazy);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // 检查是否为有效的base64图片
  const isValidImage = src && src.startsWith('data:image/') && src.includes('base64,');

  // 可视区域检测
  useEffect(() => {
    if (!lazy || !src) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observerRef.current?.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    const currentRef = imgRef.current;
    if (currentRef) {
      observerRef.current.observe(currentRef);
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [lazy, src]);

  // 图片压缩函数
  const compressImage = useCallback(async (imageSrc: string, quality: number = compressionQuality, maxSize: number = maxThumbnailSize): Promise<string> => {
    const cacheKey = `${imageSrc}_${quality}_${maxSize}`;
    
    // 检查缓存
    if (compressionCache.has(cacheKey)) {
      return compressionCache.get(cacheKey)!;
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        // 计算压缩后尺寸
        const { width, height } = img;
        const ratio = Math.min(maxSize / width, maxSize / height);
        
        if (ratio >= 1) {
          // 不需要压缩
          compressionCache.set(cacheKey, imageSrc);
          resolve(imageSrc);
          return;
        }

        canvas.width = width * ratio;
        canvas.height = height * ratio;

        // 绘制压缩后的图片
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // 转换为base64
        const compressedSrc = canvas.toDataURL('image/jpeg', quality);
        compressionCache.set(cacheKey, compressedSrc);
        resolve(compressedSrc);
      };
      
      img.onerror = () => resolve(imageSrc);
      img.src = imageSrc;
    });
  }, [compressionQuality, maxThumbnailSize]);

  // 初始化缩略图
  useEffect(() => {
    if (!isValidImage || !isInView) return;

    const generateThumbnail = async () => {
      try {
        const compressed = await compressImage(src!);
        setThumbnailSrc(compressed);
      } catch (error) {
        console.error('生成缩略图失败:', error);
        setThumbnailSrc(src!);
      }
    };

    generateThumbnail();
  }, [src, isValidImage, isInView, compressImage]);

  // 处理图片加载
  const handleImageLoad = useCallback(() => {
    setIsLoading(false);
    setImageError(false);
  }, []);

  // 处理图片错误
  const handleImageError = useCallback(() => {
    setIsLoading(false);
    setImageError(true);
  }, []);

  // 切换显示状态
  const toggleVisibility = async () => {
    if (!isVisible) {
      setIsLoading(true);
      setImageError(false);

      // 强制设置为可视状态，确保图片能够立即加载
      setIsInView(true);

      // 如果是首次显示，确保缩略图已生成
      if (!thumbnailSrc && isValidImage) {
        try {
          const compressed = await compressImage(src!);
          setThumbnailSrc(compressed);
        } catch (error) {
          console.error('生成缩略图失败:', error);
          setThumbnailSrc(src!);
          setImageError(true);
        } finally {
          setIsLoading(false);
        }
      } else {
        // 如果缩略图已存在，直接结束加载状态
        setIsLoading(false);
      }
    }
    setIsVisible(!isVisible);
  };

  // 下载图片（使用原始尺寸）
  const downloadImage = () => {
    if (!isValidImage) return;
    
    const link = document.createElement('a');
    link.href = src!; // 使用原始图片
    link.download = `${alt}_${type}_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 全屏查看
  const openFullscreen = () => {
    setIsFullscreen(true);
  };

  // 关闭全屏
  const closeFullscreen = () => {
    setIsFullscreen(false);
  };

  // 获取图片大小信息
  const getImageSizeInfo = (base64String: string) => {
    try {
      // 估算base64图片大小 (字符数 * 0.75 / 1024)
      const sizeKB = Math.round((base64String.length * 0.75) / 1024);
      if (sizeKB > 1024) {
        return `${(sizeKB / 1024).toFixed(1)}MB`;
      } else if (sizeKB < 1) {
        return '<1KB';
      } else {
        return `${sizeKB}KB`;
      }
    } catch {
      return '未知大小';
    }
  };

  // 获取图片尺寸
  const getImageDimensions = useCallback((imageSrc: string): Promise<{width: number, height: number}> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.width, height: img.height });
      img.onerror = () => resolve({ width: 0, height: 0 });
      img.src = imageSrc;
    });
  }, []);

  if (!isValidImage) {
    return (
      <div className={`flex items-center gap-2 text-gray-400 text-sm ${className}`}>
        <ImageIcon className="w-4 h-4" />
        <span>无图片</span>
      </div>
    );
  }

  return (
    <>
      <div className={`space-y-2 ${className}`}>
        {/* 控制按钮 */}
        {showToggle && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleVisibility}
              className="flex items-center gap-1 text-xs"
            >
              {type === 'payment' ? (
                <>
                  <span className="w-3 h-3 bg-blue-500 rounded"></span>
                  支付凭证
                </>
              ) : (
                <>
                  <span className="w-3 h-3 bg-green-500 rounded"></span>
                  聊天记录
                </>
              )}
              {isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </Button>
            
            {isVisible && (
              <Button
                variant="ghost"
                size="sm"
                onClick={downloadImage}
                className="text-xs"
                title="下载图片"
              >
                <Download className="w-3 h-3" />
              </Button>
            )}
          </div>
        )}

        {/* 图片显示区域 */}
        {isVisible && (
          <div className="relative" ref={imgRef}>
            {/* 懒加载占位符 */}
            {lazy && !isInView && (
              <div className="flex items-center justify-center w-32 h-32 bg-gray-100 rounded-lg border">
                <div className="text-center text-gray-400">
                  <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                  <span className="text-xs">点击加载</span>
                </div>
              </div>
            )}

            {/* 加载状态 */}
            {isInView && isLoading && (
              <div className="flex items-center justify-center w-32 h-32 bg-gray-100 rounded-lg border">
                <div className="text-center text-gray-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                  <span className="text-xs">加载中...</span>
                </div>
              </div>
            )}

            {/* 错误状态 */}
            {isInView && imageError && (
              <div className="flex flex-col items-center justify-center w-32 h-32 bg-red-50 rounded-lg border border-red-200">
                <X className="w-6 h-6 text-red-400 mb-1" />
                <span className="text-xs text-red-600">加载失败</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleVisibility}
                  className="text-xs mt-1 text-red-600"
                >
                  重试
                </Button>
              </div>
            )}

            {/* 图片本体 */}
            {isInView && !imageError && thumbnailSrc && (
              <div className="relative group">
                <img
                  src={thumbnailSrc}
                  alt={alt}
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                  className={`
                    max-w-xs max-h-32 object-cover rounded-lg border border-gray-200 
                    cursor-pointer transition-all duration-200 hover:shadow-md hover:scale-105
                    ${isLoading ? 'opacity-0' : 'opacity-100'}
                  `}
                  onClick={openFullscreen}
                  loading="lazy"
                />
                
                {/* 悬浮信息 */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center pointer-events-none">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <Maximize2 className="w-6 h-6 text-white drop-shadow-lg" />
                  </div>
                </div>

                {/* 图片信息标签 */}
                <div className="absolute bottom-1 right-1 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <div>原图: {getImageSizeInfo(src!)}</div>
                  {thumbnailSrc !== src && (
                    <div>缩略: {getImageSizeInfo(thumbnailSrc)}</div>
                  )}
                </div>

                {/* 压缩指示器 */}
                {thumbnailSrc !== src && (
                  <div className="absolute top-1 left-1 bg-blue-500 text-white text-xs px-1 py-0.5 rounded text-[10px]">
                    已压缩
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 全屏模态框 */}
      {isFullscreen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50"
          onClick={closeFullscreen}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              closeFullscreen();
            }
          }}
          tabIndex={0}
        >
          <div className="relative w-full h-full flex items-center justify-center p-4">
            {/* 关闭按钮 */}
            <Button
              variant="ghost"
              size="sm"
              onClick={closeFullscreen}
              className="absolute top-4 right-4 text-white hover:bg-white hover:bg-opacity-20 z-10"
            >
              <X className="w-6 h-6" />
            </Button>

            {/* 下载按钮 */}
            <Button
              variant="ghost"
              size="sm"
              onClick={downloadImage}
              className="absolute top-4 right-16 text-white hover:bg-white hover:bg-opacity-20 z-10"
            >
              <Download className="w-6 h-6" />
            </Button>

            {/* 全屏图片容器 */}
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={src!}
                alt={alt}
                className="max-w-full max-h-full object-contain cursor-zoom-in"
                onClick={(e) => e.stopPropagation()}
                style={{
                  maxWidth: 'calc(100vw - 2rem)',
                  maxHeight: 'calc(100vh - 8rem)',
                }}
              />
            </div>

            {/* 图片信息 */}
            <div className="absolute bottom-4 left-4 right-4 text-white text-sm">
              <div className="bg-black bg-opacity-70 px-4 py-2 rounded mx-auto max-w-fit">
                <div className="flex flex-wrap gap-4 text-xs justify-center">
                  <span>{alt}</span>
                  <span>原图: {getImageSizeInfo(src!)}</span>
                  {thumbnailSrc && thumbnailSrc !== src && (
                    <span>缩略图: {getImageSizeInfo(thumbnailSrc)}</span>
                  )}
                </div>
                <div className="mt-1 text-xs text-gray-300 text-center">
                  点击空白区域关闭 • ESC 退出
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}