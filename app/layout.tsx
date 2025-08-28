import React from 'react'
import '../styles/globals.css'

export const metadata = {
    title: 'AI Chat Application',
    description: 'A chat application powered by AI',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="zh-cn">
        <body className="bg-teal">{children}</body>
        </html>
    )
}
