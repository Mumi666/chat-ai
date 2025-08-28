import { NextRequest, NextResponse } from 'next/server';
import { type ChatConfig, Ling } from '@bearbobo/ling';
import makeQuestionPrompt from '@/lib/prompts/make-question.tpl';

export async function GET(req: NextRequest) {
    try {
        // 从环境变量获取配置
        const apiKey = process.env.VITE_KIMI_API_KEY as string;
        const endpoint = process.env.VITE_KIMI_END_POINT as string;
        const modelName = process.env.VITE_KIMI_MODEL_NAME as string;

        const question = req.nextUrl.searchParams.get('question')

        if (!question) {
            return new NextResponse('Question parameter is required', { status: 400 });
        }

        // 创建Ling配置
        const config: ChatConfig = {
            model_name: modelName,
            api_key: apiKey,
            endpoint,
            sse: true,
        };

        // ------- The work flow start --------
        const ling = new Ling(config);
        const bot = ling.createBot();
        bot.addPrompt(makeQuestionPrompt);
        bot.chat(question);

        ling.close();

        // ling.stream 已经是 ReadableStream，直接使用
        return new NextResponse(ling.stream as ReadableStream, {
            status: 200,
            headers: { 'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });

    } catch (error) {
        console.error('Error in make-question API:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
}
