import {NextRequest, NextResponse} from 'next/server';
import {type ChatConfig, Ling} from '@bearbobo/ling';
import quickAnswerPrompt from '@/lib/prompts/quick-answer.tpl';
import outlineTpl from "@/lib/prompts/outline.tpl";
import {search} from '@/lib/service/serper.search';
import * as console from "node:console";

interface IGenerateImage {
    url: string;
    error: string
}

// 调用图像生成接口的辅助函数
async function generateImage(prompt: string): Promise<IGenerateImage> {
    console.log('generateImage', prompt)
    try {
        const response = await fetch(`http://localhost:3000/api/ai/generate-image`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: prompt
            })
        });

        console.log('generateImage', response)

        const result = await response.json();

        if (result.success && result.data.output?.results?.[0]?.url) {
            return {url: result.data.output.results[0].url, error: ''};
        } else {
            console.error('图像生成失败:', result.error);
            return {
                url: 'https://res.bearbobo.com/resource/upload/vNg4ALJv/6659895-ox36cbkajrr.png',
                error: result.error
            };
        }
    } catch (error) {
        console.error('调用图像生成接口失败:', error);
        return {url: 'https://res.bearbobo.com/resource/upload/vNg4ALJv/6659895-ox36cbkajrr.png', error: error.message};
    }
}


export async function GET(reap: NextRequest) {

    const userConfig = {
        gender: 'female',
        age: '6'
    }

    try { // 从环境变量获取配置
        const apiKey = process.env.VITE_KIMI_API_KEY as string;
        const endpoint = process.env.VITE_KIMI_END_POINT as string;
        const modelName = process.env.VITE_KIMI_MODEL_NAME as string;

        const question = reap.nextUrl.searchParams.get('question')
        const query = reap.nextUrl.searchParams.get('query')
        let searchResult = ''

        if (!question) {
            return new NextResponse('Question parameter is required', {status: 400});
        }

        if (query) {
            console.log('query', query)
            const queries = query.split(';')
            const promises = queries.map(q => search(q))

            searchResult = JSON.stringify(await Promise.all(promises))
        }

        const config: ChatConfig = {
            model_name: modelName,
            api_key: apiKey,
            endpoint,
            sse: true,
        }

        const ling = new Ling(config);
        const bot = ling.createBot('quick-answer', {}, {
            response_format: {type: 'text'}
        });

        bot.addPrompt(quickAnswerPrompt, userConfig);

        const outlineBot = ling.createBot('outline')

        outlineBot.addPrompt(outlineTpl, userConfig);

        outlineBot.addFilter('image_prompt')

        outlineBot.addListener('string-response', ({uri, delta}) => {
            ling.handleTask(async () => {
                if (uri.includes('image_prompt')) {
                    const res = await generateImage(`A full-size picture suitable as a cover for children's picture books that depicts ${delta}. DO NOT use any text or symbols.`)
                    ling.sendEvent({uri: 'cover_image', delta: res.url})
                }
            })
        })

        if (searchResult) {
            bot.addPrompt(`参考资料:\n${searchResult}`)
            outlineBot.addPrompt(`参考资料:\n${searchResult}`)
        }

        bot.chat(question);
        outlineBot.chat(question);

        ling.close();

        return new NextResponse(ling.stream as ReadableStream, {
            status: 200,
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });
    } catch (e) {
        console.error('Error in make-question API:', e);
        return new NextResponse('Internal Server Error', {status: 500});
    }
}
