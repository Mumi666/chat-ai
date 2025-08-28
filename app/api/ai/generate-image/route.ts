import {NextRequest, NextResponse} from "next/server";

const apiKey = process.env.VITE_FLUX_API_KEY;
const model = process.env.VITE_FLUX_MODEL_NAME;

// 轮询获取任务结果的函数
async function pollTaskResult(taskId: string, maxAttempts: number = 30, interval: number = 2000): Promise<any> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const response = await fetch(`https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        });

        const result = await response.json();

        // 检查任务状态
        if (result.output.task_status === 'SUCCEEDED') {
            return result;
        } else if (result.output.task_status === 'FAILED') {
            throw new Error(`任务失败: ${result.output.message || '未知错误'}`);
        }

        // 如果任务还在进行中，等待一段时间后继续轮询
        if (attempt < maxAttempts - 1) {
            await new Promise(resolve => setTimeout(resolve, interval));
        }
    }

    throw new Error('任务超时，请稍后重试');
}

export async function POST(request: NextRequest) {
    console.log('进入到生成图片接口')
    try {
        const {prompt} = await request.json();

        // 发起图像生成任务
        const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'X-DashScope-Async': 'enable'
            },
            body: JSON.stringify({
                "model": model,
                "input": {
                    "prompt": prompt,
                },
                "parameters": {
                    "size": "1024*1024",
                    "seed": 42,
                    "steps": 40,
                }
            })
        });

        const taskResult = await response.json();

        // 检查任务是否成功提交
        if (!taskResult.output.task_id) {
            return NextResponse.json({
                success: false,
                error: '任务提交失败',
                details: taskResult
            }, { status: 400 });
        }

        // 轮询获取最终结果
        const finalResult = await pollTaskResult(taskResult.output.task_id);

        return NextResponse.json({
            success: true,
            data: finalResult,
            taskId: taskResult.output.task_id
        });

    } catch (error) {
        console.error('图像生成错误:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : '生成图像时发生未知错误'
        }, { status: 500 });
    }
}

// 保留GET方法，用于手动查询特定任务状态（可选）
export async function GET(request: NextRequest) {
    try {
        const taskId = request.nextUrl.searchParams.get('taskId');

        if (!taskId) {
            return NextResponse.json({
                success: false,
                error: '缺少taskId参数'
            }, { status: 400 });
        }

        const response = await fetch(`https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        });

        const result = await response.json();

        return NextResponse.json({
            success: true,
            data: result
        });

    } catch (error) {
        console.error('查询任务状态错误:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : '查询任务状态时发生未知错误'
        }, { status: 500 });
    }
}
