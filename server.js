import http from 'node:http';
import { OpenAI } from 'openai';
import { connectDB, questionAndAnswerCollection } from './db.js';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();
const PORT = 3226;

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

await connectDB();

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/ask' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', async () => {
      try {
        const { question, history = [] } = JSON.parse(body);

        // Detect location and specialty separately
        let location = null, specialty = null;

        if (/food/i.test(question)) {
          const match = question.match(/in\s+([a-zA-Z\s]+)/i);
          location = match ? match[1].trim() : null;
        }

        if (/doctor|specialist/i.test(question)) {
          const match = question.match(/in\s+([a-zA-Z\s]+)/i);
          specialty = match ? match[1].trim() : null;
        }

        // Build query strings
        let query = location ? `?location=${encodeURIComponent(location)}` : '';
        let query1 = specialty ? `?specialty=${encodeURIComponent(specialty)}` : '';

        // Fetch data
        const allFoods = await fetch(`https://foodmed-server3.onrender.com/submissions${query}`).then(r => r.json());

        const allDoctors = await fetch(`https://foodmed-firstserver-backup.onrender.com/doctors${query1}`).then(d => d.json());

        // Pass both to OpenAI
        const messagesToSend = [
          { role: 'system', content: 'You are FoodMed AI. Answer only using the provided food and doctor data. If nothing matches, say so.' },
          ...history,
          { role: 'user', content: `Food data: ${JSON.stringify(allFoods)}. Doctor data: ${JSON.stringify(allDoctors)}. Question: ${question}` }
        ];


        // Pass the filtered/queried data to OpenAI

        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: messagesToSend
        });

        const answer = completion.choices[0].message.content;

        // Save Q&A in MongoDB
        await questionAndAnswerCollection.insertOne({
          question,
          location: location || 'unknown',
          specialty: specialty || 'unknown',
          answer,
          createdAt: new Date(),
        });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ answer }));

      } catch (error) {
        console.error("❌ Error in /ask:", error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`🚀 AskAI server running at http://localhost:${PORT}`);
});




// import http from 'node:http';
// import { OpenAI } from 'openai';
// import { connectDB, questionAndAnswerCollection } from './db.js';
// import dotenv from 'dotenv';
// import fetch from 'node-fetch';

// dotenv.config();
// const PORT = 3226;

// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY
// });

// await connectDB();

// const server = http.createServer(async (req, res) => {
//   res.setHeader('Access-Control-Allow-Origin', '*');
//   res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE');
//   res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
//   res.setHeader('Content-Type', 'application/json');

//   if (req.method === 'OPTIONS') {
//     res.writeHead(204);
//     res.end();
//     return;
//   }

//   if (req.url === '/ask' && req.method === 'POST') {
//     let body = '';
//     req.on('data', chunk => body += chunk.toString());
//     req.on('end', async () => {
//       try {
//         const { question, userId } = JSON.parse(body);

//         // 1️⃣ Extract location from question (very basic — can improve later)
//         const locationMatch = question.match(/in\s+([a-zA-Z\s]+)/i);
//         const location = locationMatch ? locationMatch[1].trim() : null;

//         // 2️⃣ Fetch all food requests from Server 1
//         const foodUrl = `https://foodmed-server3.onrender.com/requests?type=food&id=${userId}`;
//         const allFoods = await fetch(foodUrl).then(r => r.json());

//         // 3️⃣ Filter by location if available
//         const filteredFoods = location
//           ? allFoods.filter(item => item.location?.toLowerCase() === location.toLowerCase())
//           : allFoods;

//         // 4️⃣ Ask AI to answer based only on filtered data
//         const completion = await openai.chat.completions.create({
//           model: 'gpt-4o-mini',
//           messages: [
//             {
//               role: 'system',
//               content: 'You are FoodMed AI. Only answer using the provided food data. If no data matches, say so.'
//             },
//             {
//               role: 'user',
//               content: `Food data: ${JSON.stringify(filteredFoods)}. Question: ${question}`
//             }
//           ]
//         });

//         const answer = completion.choices[0].message.content;

//         // 5️⃣ Save in MongoDB
//         await questionAndAnswerCollection.insertOne({
//           question,
//           location: location || 'unknown',
//           answer,
//           createdAt: new Date(),
//         });

//         res.writeHead(200, { 'Content-Type': 'application/json' });
//         res.end(JSON.stringify({ answer }));

//       } catch (error) {
//         console.error("❌ Error in /ask:", error);
//         res.writeHead(500, { 'Content-Type': 'application/json' });
//         res.end(JSON.stringify({ error: error.message }));
//       }
//     });
//   } else {
//     res.writeHead(404);
//     res.end('Not found');
//   }
// });

// server.listen(PORT, () => {
//   console.log(`🚀 AskAI server running at http://localhost:${PORT}`);
// });














// // import http from 'node:http';
// // import { OpenAI } from 'openai';
// // import fetch from 'node-fetch';
// // import { connectDB, questionAndAnswerCollection } from './db.js';

// // import dotenv from 'dotenv';

// // dotenv.config();
// // const PORT = 3226;

// // const openai = new OpenAI({ 
// //   apiKey: process.env.OPENAI_API_KEY
// // }) 

// // await connectDB();

// // const server = http.createServer(async(req, res)=>{
// //     res.setHeader('Access-Control-Allow-Origin', '*');
// //   res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE');
// //   res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
// //   res.setHeader('Content-Type', 'application/json');

// //   if (req.method === 'OPTIONS') {
// //     res.writeHead(204, {
// //       'Access-Control-Allow-Origin': '*',
// //       'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE',
// //       'Access-Control-Allow-Headers': 'Content-Type'
// //     })
// //     res.end()
// //     return
// //   }
// //   if(req.url === '/ask' && req.method === 'POST'){
// //     let body = '';
// //     req.on('data', chunk => body += chunk.toString())
// //     req.on('end', async()=>{
// //       try {
// //         const { question } = JSON.parse(body)
// //         // send question to OpenAI
// //         const completion = await openai.chat.completions.create({
// //           model: 'gpt-4o-mini',
// //           messages: [{ role: 'user', content: question }]
// //         });

// //         const answer = completion.choices[0].message.content

// //         // store in MongoDB
// //         await questionAndAnswerCollection.insertOne({
// //           question,
// //           answer,
// //           createdAt: new Date(),
// //         });
        
// //         // Return the answer to the frontend
// //         res.writeHead(200, { 'Content-Type': 'application/json' });
// //         res.end(JSON.stringify({ answer }))
// //       } catch (error) {
// //           console.error("❌ Error in /ask:", error);
// //           res.writeHead(500, { 'Content-Type': 'application/json' });
// //           res.end(JSON.stringify({ error: error.message }));
// //         }
// //     })
// //   }
// //   else{
// //     res.writeHead(404)
// //     res.end('Not found')
// //   }
// // })

// // server.listen(PORT, ()=>{
// //   console.log(`This is connecting to server: http://localhost:${PORT}`)
// // })