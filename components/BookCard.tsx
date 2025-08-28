import Image from "next/image";

export function BookCard({imageUrl, description}: { imageUrl: any, description: any }) {
    return (
        <>
            {description && (
                <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden max-w-sm mx-auto">
                    {/* 图片容器 */}
                    <div className="relative w-full h-48 overflow-hidden">
                        {imageUrl ? (
                            <Image
                                width={200}
                                height={200}
                                src={imageUrl}
                                alt="图片"
                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                            />
                        ) : (
                            <Image
                                width={200}
                                height={200}
                                src="https://res.bearbobo.com/resource/upload/hR5b3aZt/10wwhys-aszp2n7g6wp.jpeg"
                                alt="展位图片"
                                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                            />
                        )}
                    </div>

                    {/* 内容容器 */}
                    <div className="p-4">
                        <div className="text-gray-700 text-sm leading-relaxed line-clamp-3">
                            {description}
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
