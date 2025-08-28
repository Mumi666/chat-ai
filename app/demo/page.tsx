'use client'

import React, {useState, useRef, useEffect} from "react";
// import * as process from "node:process";

export default function Page() {
    const apiKey = process.env.VITE_FLUX_API_KEY;
    const model = process.env.VITE_FLUX_MODEL;

    const [imageUrl, setImageUrl] = useState('https://res.bearbobo.com/resource/upload/vNg4ALJv/6659895-ox36cbkajrr.png')
    const [taskId, setTaskId] = useState('')

    const handleClick = async () => {
        const prompt = document.getElementById('prompt') as HTMLInputElement
        const response = await fetch('/api/ai/generate-image', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: prompt.value
            })
        })

        const result = await response.json()
        console.log('result', result)
        setTaskId(result.output.task_id)
    }


    const loadImage = async () => {
        const response = await fetch('/api/ai/generate-image?taskId=' + '89e72fc8-c85a-4e2a-b2e4-23ed87516d3c', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        })

        const result = await response.json()
        console.log('result', result)

        if (result.output.task_status === 'SUCCEEDED') {
            setImageUrl(result.output.results[0].url)
            return
        }
    }

    function adjustIframe() {

    }


    return <div className="p-4">
        {/*<h1 className="text-2xl font-bold mb-4">测试flux文生图</h1>*/}
        {/*<div className="mb-4 flex items-center gap-2">*/}
        {/*    <label htmlFor="prompt" className="text-gray-700">提示词</label>*/}
        {/*    <input type="text" id="prompt" value="A lovely rabbit" className="border rounded-md px-3 py-2 flex-1"/>*/}
        {/*    <button className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600" onClick={()=> handleClick()}>提交</button>*/}
        {/*</div>*/}
        {/*<div className="mt-4">*/}
        {/*    <img src={imageUrl} alt="" className="max-w-full h-auto rounded-lg shadow-lg"/>*/}
        {/*</div>*/}
        {/*<button onClick={() => loadImage()}>查看</button>*/}
    </div>
}
