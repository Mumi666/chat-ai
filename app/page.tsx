'use client'

import React, {useState, useRef, useEffect} from "react";
import {BookCard} from "@/components/BookCard";
import Image from "next/image";

type Message = {
    role: 'user' | 'assistant';
    content: string | string[];
    type: string;
    id: string;
    imageUrl?: string;
    description?: string;
};

export default function Page() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const [queries, setQueries] = useState<string[][]>([])

    // let queries: string[][] = []

    // Scroll to bottom whenever messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
    }, [messages]);


    const sendQuestion = async (question: string) => {
        const userMessage: Message = {role: 'user', content: question, type: 'text', id: Date.now().toString()};
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        // 使用 EventSource
        const eventSource = new EventSource(`/api/ai/make-question?question=${encodeURIComponent(question)}`);
        const rewriteQuestion: string[] = []


        eventSource.onmessage = (event) => {

            const {uri, delta} = JSON.parse(event.data);
            let match = uri.match(/questions\/(\d+)\/question$/)

            if (match) {
                const index = parseInt(match[1]);
                rewriteQuestion[index] = rewriteQuestion[index] || '';
                rewriteQuestion[index] += delta;
            }


            match = uri.match(/questions\/(\d+)\/query\/(\d+)$/)
            if (match) {
                const index = parseInt(match[1]);
                const queryIndex = parseInt(match[2]);
                queries[index] = queries[index] || [];
                queries[index][queryIndex] = queries[index][queryIndex] || '';
                queries[index][queryIndex] += delta;
                setQueries(queries)
                console.log('make query',queries)
            }


            setMessages((prev) => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];


                if (lastMessage?.role === 'assistant') {
                    lastMessage.content = rewriteQuestion;
                } else {
                    newMessages.push({role: 'assistant', content: rewriteQuestion, type: 'select', id: Date.now().toString()});
                }

                return newMessages;
            });

        }

        eventSource.onerror = () => {
            eventSource.close();
            setIsLoading(false);
        };

        eventSource.addEventListener('finished', () => {
            eventSource.close();
            setIsLoading(false);
        });
    }

    const handleSubmitWithEventSource = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        await sendQuestion(input)

    };

    const loadQuickAnswer = async (question: string, index: number) => {
        console.log('queries',queries)
        const query = queries[index].join(';')
        const eventSource = new EventSource(`/api/ai/quick-answer?question=${encodeURIComponent(question)}&query=${encodeURIComponent(query)}`);
        let rewriteQuestion: string = ''
        let currentImageUrl: string = '' // 移到外层作用域
        let currentDescription: string = '' // 移到外层作用域


        console.log(query)

        const messageId = Date.now().toString()

        setMessages((prev) => [...prev, {
            id: messageId,
            role: 'assistant',
            content: '',
            type: 'text'
        }]);


        eventSource.onmessage = (event) => {
            const {uri, delta} = JSON.parse(event.data);

            console.log('uri', uri)

            let match = uri.match(/cover_image$/)

            if (match) {
               currentImageUrl = delta
            }

            match = uri.match(/introduction$/)
            if (match) {
                currentDescription += delta
            }

            if (!uri.includes('cover_image') && !uri.includes('introduction')) {
                rewriteQuestion += delta;
            }

            setMessages((prev) => {
               const newMessages = [...prev];

                // 根据 ID 找到要更新的消息
                const targetMessageIndex = newMessages.findIndex(m => m.id === messageId);
                if (targetMessageIndex !== -1) {
                    newMessages[targetMessageIndex].content = rewriteQuestion;
                    newMessages[targetMessageIndex].imageUrl = currentImageUrl
                    newMessages[targetMessageIndex].description = currentDescription
                }

                return newMessages;
            });
        };


        eventSource.onerror = () => {
            eventSource.close();
        };

        eventSource.addEventListener('finished', () => {
            eventSource.close();
        });
    }

    const handleSelectQuestion = async (selectedQuestion: string, index: number) => {
        await loadQuickAnswer(selectedQuestion, index)
    };
    return (
        <div className="flex flex-col h-screen max-w-3xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4 text-center">智能对话</h1>

            <div className="flex-1 overflow-auto mb-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                {messages.length === 0 ? (
                    <div className="text-center text-gray-500 my-8">
                        在下方发送一条消息，开始对话吧。
                    </div>
                ) : (
                    messages.map((message, index) => (
                        <div
                            key={index}
                            className={`mb-4 p-3 rounded-lg max-w-[80%] ${
                                message.role === 'user'
                                    ? 'bg-blue-100 ml-auto'
                                    : 'bg-gray-200 mr-auto'
                            }`}
                        >
                            <div className="font-semibold mb-1">
                                {message.role === 'user' ? 'You' : 'AI Assistant'}
                            </div>
                            {message.type === 'text' && <div className="message-content">{message.content}</div>}
                            {message.type === 'text' && <BookCard imageUrl={message.imageUrl} description={message.description}/> }
                            {message.type === 'select' && Array.isArray(message.content) && (
                                <div className="space-y-2 mt-2">
                                    <p className="text-sm text-gray-600 mb-3">请选择一个问题：</p>
                                    {message.content.map((item, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleSelectQuestion(item, index)}
                                            className="w-full p-3 text-left border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-all duration-200 bg-white shadow-sm hover:shadow-md"
                                        >
                                            {item}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                )}
                <div ref={messagesEndRef}/>
            </div>

            <form onSubmit={handleSubmitWithEventSource} className="flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message here..."
                    className="flex-1 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isLoading}
                />
                <button
                    type="submit"
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-blue-300 disabled:cursor-not-allowed"
                    disabled={isLoading || !input.trim()}
                >
                    {isLoading ? '发送中...' : '发送'}
                </button>
            </form>
        </div>
    );
}
