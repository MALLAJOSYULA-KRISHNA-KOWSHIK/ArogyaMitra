import asyncio
import httpx

async def main():
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.get("http://localhost:8000/facilities/nearby?latitude=28.7041&longitude=77.1025&radius=10.0")
        print(res.status_code)
        print(res.text)

if __name__ == "__main__":
    asyncio.run(main())
