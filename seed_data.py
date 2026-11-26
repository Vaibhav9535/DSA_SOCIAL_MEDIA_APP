"""
seed_data.py
============
Pre-populates ChanakyaLink with realistic university social media posts:
- High quality real campus photos (Chanakya University academic block, amphitheatre,
  library, engineering labs, sunset, quad, student lounge, DSA project doc).
- Instagram / Retro style posts with comments, likes, and discussions.
- 25 students, 45 connections, dense K-Way heap timeline.
- Purely fictional student names and personas (no real or spoofed staff names).
"""

import time
from typing import Optional, Union
from pathlib import Path
import config
from services.network_service import NetworkService
from storage.db import Database


def seed_database(db_path: Optional[Union[str, Path]] = None, reset: bool = True):
    resolved_path = str(db_path or config.DB_PATH)
    print(f"🌱 Initializing ChanakyaLink Seed Data at {resolved_path}...")
    db = Database(resolved_path)
    if reset:
        print("🧹 Clearing previous records...")
        db.clear_all_data()

    service = NetworkService(db_path=db_path)
    now = time.time()

    # ================================================================
    # 1. 25 FICTIONAL STUDENTS ACROSS ENGINEERING BRANCHES
    # ================================================================
    students = [
        {
            "username": "aravind_n",
            "password": "password123",
            "full_name": "Aravind Narasimhan",
            "programme": "B.Tech CSAI",
            "year": 3,
            "bio": "Systems programmer & parallel computing nerd. Working on our 3D graph visualizer and in-memory heap engines.",
            "skills": ["C++", "Python", "CUDA", "Graph Algorithms", "Distributed Systems"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Aravind+N&backgroundColor=1d4ed8&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "ananya_s",
            "password": "password123",
            "full_name": "Ananya Sharma",
            "programme": "B.Tech CSAI",
            "year": 3,
            "bio": "NLP & Knowledge Graphs researcher. Often found reading papers by the university amphitheatre.",
            "skills": ["Python", "HuggingFace", "LangChain", "FastAPI", "PyTorch"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Ananya+S&backgroundColor=0f766e&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "rohit_v",
            "password": "password123",
            "full_name": "Rohit Verma",
            "programme": "B.Tech EECS",
            "year": 3,
            "bio": "Autonomous robotics & SLAM. Flying drones across the campus quadrangle.",
            "skills": ["ROS2", "C++", "OpenCV", "PX4 Autopilot", "Robotics"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Rohit+V&backgroundColor=c2410c&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "meera_k",
            "password": "password123",
            "full_name": "Meera Krishnan",
            "programme": "B.Tech EECS",
            "year": 2,
            "bio": "Embedded firmware hacker. Living in the hardware lab tinkering with STM32 and PCB boards.",
            "skills": ["Embedded C", "STM32", "KiCad", "FreeRTOS", "UART"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Meera+K&backgroundColor=7e22ce&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "kavya_p",
            "password": "password123",
            "full_name": "Kavya Patel",
            "programme": "B.Tech EVE",
            "year": 3,
            "bio": "Designing custom silicon pipelined cores. Verilog, Chisel & FPGA synthesis.",
            "skills": ["Verilog", "RISC-V", "FPGA", "Chisel", "Digital Logic"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Kavya+P&backgroundColor=db2777&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "dev_menon",
            "password": "password123",
            "full_name": "Dev Menon",
            "programme": "B.Tech AIML",
            "year": 2,
            "bio": "Computer Vision enthusiast. Deploying edge models on NVIDIA Jetson in the lab.",
            "skills": ["Python", "TensorFlow", "OpenCV", "YOLOv8", "Jetson"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Dev+M&backgroundColor=0284c7&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "tanvi_b",
            "password": "password123",
            "full_name": "Tanvi Bhat",
            "programme": "B.Tech CSAI",
            "year": 4,
            "bio": "Full-stack web engineer, React fan & competitive coder. Campus tech coordinator.",
            "skills": ["TypeScript", "React", "Go", "Docker", "Tailwind"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Tanvi+B&backgroundColor=b91c1c&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "siddharth_j",
            "password": "password123",
            "full_name": "Siddharth Joshi",
            "programme": "B.Tech EVE",
            "year": 4,
            "bio": "Software-defined radio & amateur radio operator. Antennas on the hostel terrace.",
            "skills": ["DSP", "GNU Radio", "MATLAB", "SDR"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Siddharth+J&backgroundColor=047857&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "nisha_r",
            "password": "password123",
            "full_name": "Nisha Reddy",
            "programme": "B.Tech CSAI",
            "year": 2,
            "bio": "OS internals & low-level Rust. Minimal hypervisors from scratch.",
            "skills": ["C", "Rust", "Linux", "QEMU", "Kernels"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Nisha+R&backgroundColor=d97706&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "arjun_m",
            "password": "password123",
            "full_name": "Arjun Mehta",
            "programme": "B.Tech AIML",
            "year": 3,
            "bio": "Multi-agent reinforcement learning. Simulating swarm coordination.",
            "skills": ["Python", "JAX", "Ray", "Gymnasium"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Arjun+M&backgroundColor=4f46e5&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "priya_d",
            "password": "password123",
            "full_name": "Priya Das",
            "programme": "B.Tech EECS",
            "year": 4,
            "bio": "Solar energy systems & high-efficiency power inverters.",
            "skills": ["Power Electronics", "MATLAB", "Simulink", "Solar"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Priya+D&backgroundColor=65a30d&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "vikram_s",
            "password": "password123",
            "full_name": "Vikram Singh",
            "programme": "B.Tech CSAI",
            "year": 3,
            "bio": "CTF player & cybersecurity researcher. Reverse engineering binaries.",
            "skills": ["Security", "Wireshark", "Reverse Eng", "Python", "Linux"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Vikram+S&backgroundColor=52525b&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "lakshmi_n",
            "password": "password123",
            "full_name": "Lakshmi Nair",
            "programme": "B.Tech AIML",
            "year": 2,
            "bio": "Speech ML for Indian languages. Fine-tuning Whisper on regional dialects.",
            "skills": ["Audio ML", "Whisper", "PyTorch", "Python"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Lakshmi+N&backgroundColor=be185d&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "rahul_g",
            "password": "password123",
            "full_name": "Rahul Gupta",
            "programme": "B.Tech EVE",
            "year": 2,
            "bio": "Analog CMOS circuits & transistor-level layouts in Cadence Virtuoso.",
            "skills": ["SPICE", "Cadence", "Analog Design"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Rahul+G&backgroundColor=0369a1&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "sneha_t",
            "password": "password123",
            "full_name": "Sneha Thomas",
            "programme": "B.Tech CSAI",
            "year": 4,
            "bio": "Database storage engines & distributed systems. B+ trees in Go and Rust.",
            "skills": ["Go", "Rust", "Distributed Storage", "RocksDB"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Sneha+T&backgroundColor=4338ca&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "karthik_r",
            "password": "password123",
            "full_name": "Karthik Ramesh",
            "programme": "B.Tech EECS",
            "year": 3,
            "bio": "Drone aerodynamics & PX4 autopilot flight control. Badminton enthusiast.",
            "skills": ["PX4", "C++", "Control Theory", "ROS2"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Karthik+R&backgroundColor=059669&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "divya_c",
            "password": "password123",
            "full_name": "Divya Choudhary",
            "programme": "B.Tech AIML",
            "year": 3,
            "bio": "Generative diffusion models applied to healthcare imaging.",
            "skills": ["Diffusers", "PyTorch", "Vision AI"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Divya+C&backgroundColor=9333ea&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "nikhil_b",
            "password": "password123",
            "full_name": "Nikhil Banerjee",
            "programme": "B.Tech CSAI",
            "year": 2,
            "bio": "3D graphics, shaders & software rasterization engines.",
            "skills": ["C++", "Vulkan", "OpenGL", "Shaders", "SIMD"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Nikhil+B&backgroundColor=475569&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "ishaan_w",
            "password": "password123",
            "full_name": "Ishaan Wadhwa",
            "programme": "B.Tech EVE",
            "year": 3,
            "bio": "Optical fiber communication & photonic links.",
            "skills": ["Photonics", "MATLAB", "Signal Processing"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Ishaan+W&backgroundColor=0891b2&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "maya_j",
            "password": "password123",
            "full_name": "Maya Jain",
            "programme": "B.Tech AIML",
            "year": 4,
            "bio": "Production MLOps pipelines & Kubernetes cluster management.",
            "skills": ["MLOps", "Kubernetes", "Spark", "Docker"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Maya+J&backgroundColor=8b5cf6&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "sameer_k",
            "password": "password123",
            "full_name": "Sameer Kumar",
            "programme": "B.Tech CSAI",
            "year": 3,
            "bio": "Zero-knowledge cryptography & decentralized networks.",
            "skills": ["Solidity", "Rust", "Web3", "ZKPs"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Sameer+K&backgroundColor=2563eb&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "anjali_v",
            "password": "password123",
            "full_name": "Anjali Venkat",
            "programme": "B.Tech EECS",
            "year": 2,
            "bio": "Wearable biomedical sensing & ultra-low power circuits.",
            "skills": ["BLE", "Circuits", "Biomedical", "Arduino"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Anjali+V&backgroundColor=ec4899&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "harsh_p",
            "password": "password123",
            "full_name": "Harsh Pandey",
            "programme": "B.Tech CSAI",
            "year": 1,
            "bio": "Freshman algorithms grinder. Codeforces specialist.",
            "skills": ["C++", "Algorithms", "Git"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Harsh+P&backgroundColor=3b82f6&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "ritu_s",
            "password": "password123",
            "full_name": "Ritu Saxena",
            "programme": "B.Tech AIML",
            "year": 1,
            "bio": "Freshman hackathon winner! Exploring AI pipelines.",
            "skills": ["Python", "Pandas", "Streamlit"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Ritu+S&backgroundColor=e11d48&textColor=ffffff&fontSize=38&fontWeight=700"
        },
        {
            "username": "aditya_l",
            "password": "password123",
            "full_name": "Aditya Lal",
            "programme": "B.Tech EECS",
            "year": 1,
            "bio": "Robotics & microcontrollers enthusiast. First year.",
            "skills": ["Arduino", "Basic Circuits", "3D Printing"],
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Aditya+L&backgroundColor=14b8a6&textColor=ffffff&fontSize=38&fontWeight=700"
        },
    ]

    print(f"👥 Registering {len(students)} student profiles...")
    for s in students:
        service.signup_user(
            username=s["username"],
            password=s["password"],
            full_name=s["full_name"],
            programme=s["programme"],
            year=s["year"],
            bio=s["bio"],
            skills=s["skills"],
            avatar_url=s["avatar_url"]
        )

    # ================================================================
    # 2. NETWORK CONNECTIONS
    # ================================================================
    accepted_pairs = [
        ("aravind_n", "ananya_s"),
        ("aravind_n", "dev_menon"),
        ("ananya_s", "dev_menon"),
        ("ananya_s", "tanvi_b"),
        ("aravind_n", "rohit_v"),
        ("rohit_v", "meera_k"),
        ("rohit_v", "kavya_p"),
        ("meera_k", "kavya_p"),
        ("kavya_p", "siddharth_j"),
        ("meera_k", "siddharth_j"),
        ("ananya_s", "kavya_p"),
        ("aravind_n", "nisha_r"),
        ("aravind_n", "sneha_t"),
        ("aravind_n", "vikram_s"),
        ("ananya_s", "divya_c"),
        ("ananya_s", "lakshmi_n"),
        ("ananya_s", "arjun_m"),
        ("rohit_v", "karthik_r"),
        ("meera_k", "anjali_v"),
        ("meera_k", "rahul_g"),
        ("kavya_p", "rahul_g"),
        ("kavya_p", "ishaan_w"),
        ("dev_menon", "arjun_m"),
        ("dev_menon", "divya_c"),
        ("tanvi_b", "sneha_t"),
        ("tanvi_b", "maya_j"),
        ("tanvi_b", "sameer_k"),
        ("siddharth_j", "ishaan_w"),
        ("siddharth_j", "priya_d"),
        ("nisha_r", "vikram_s"),
        ("nisha_r", "sneha_t"),
        ("arjun_m", "divya_c"),
        ("arjun_m", "maya_j"),
        ("priya_d", "anjali_v"),
        ("priya_d", "karthik_r"),
        ("lakshmi_n", "divya_c"),
        ("nikhil_b", "aravind_n"),
        ("nikhil_b", "dev_menon"),
        ("sameer_k", "vikram_s"),
        ("maya_j", "sneha_t"),
        ("harsh_p", "nikhil_b"),
        ("harsh_p", "ritu_s"),
        ("ritu_s", "lakshmi_n"),
        ("aditya_l", "meera_k"),
        ("aditya_l", "harsh_p"),
    ]

    print("🤝 Forming connection network...")
    for u, v in accepted_pairs:
        service.send_connection_request(u, v)
        service.accept_connection_request(receiver=v, sender=u)

    service.send_connection_request("tanvi_b", "aravind_n")
    service.send_connection_request("siddharth_j", "dev_menon")
    service.send_connection_request("harsh_p", "aravind_n")
    service.send_connection_request("ritu_s", "ananya_s")

    # ================================================================
    # 3. REAL UNIVERSITY SOCIAL POSTS (WITH USER'S ACTUAL CAMPUS PHOTOS)
    # ================================================================
    posts_data = [
        {
            "author": "kavya_p",
            "content": "Final prep for the Mini Project - DSA (CSAI-EVE-EECS) submission! Rubric reminder: 30 marks Core DSA, 20 marks Implementation, 10 marks Report, 40 marks Viva. In-memory data structures are ready to roll! 💯📝",
            "image_url": "/campus/dsa_assignment.jpg",
            "likes": ["aravind_n", "ananya_s", "rohit_v", "meera_k", "tanvi_b", "siddharth_j", "dev_menon"],
            "comments": [
                ("aravind_n", "Our Adjacency List graph and K-way Heap timeline merge are 100% verified.", [
                    ("kavya_p", "All 16 unit tests passing without a single warning. Let's ace the viva tomorrow!")
                ]),
                ("harsh_p", "Good luck seniors! Inspiring work for us freshmen.", [])
            ],
            "time_offset": -3600 * 1
        },
        {
            "author": "ananya_s",
            "content": "Sunset cloud cover over Chanakya University! Golden orange and purple gradients spreading across the Bengaluru sky this evening. You could spend hours just watching the cloud formations shift from the terrace 🌅☁️",
            "image_url": "/campus/sunset_campus.jpg",
            "likes": ["aravind_n", "dev_menon", "tanvi_b", "rohit_v", "kavya_p", "lakshmi_n"],
            "comments": [
                ("aravind_n", "Those evening clouds over Devanahalli are unreal today!", [
                    ("ananya_s", "Shot right from the 2nd floor library terrace!")
                ]),
                ("tanvi_b", "Let's all catch up here for chai after the DSA viva evaluation tomorrow?", [
                    ("rohit_v", "Count me in! Finishing up our rover report right now.")
                ])
            ],
            "time_offset": -3600 * 3
        },
        {
            "author": "aravind_n",
            "content": "Heavy morning clouds greeting us at the campus main gate! Cool breeze, overcast skies, and that classic 21°C Bengaluru weather before morning algorithms lab ☁️🍃",
            "image_url": "/campus/campus_main.jpg",
            "likes": ["ananya_s", "dev_menon", "rohit_v", "sneha_t", "kavya_p", "siddharth_j"],
            "comments": [
                ("dev_menon", "The 100k node benchmark results are looking super clean Aravind!", [
                    ("aravind_n", "Yes! Down to 14ms on the BFS shortest path traversal.")
                ]),
                ("meera_k", "See you at the Engineering Block at 10!", [])
            ],
            "time_offset": -3600 * 5
        },
        {
            "author": "rohit_v",
            "content": "Dramatic Bengaluru monsoon clouds rolling in right above campus! Pointed the lens up from the central quadrangle before the storm hit. 95% towering cumulonimbus clouds, 5% campus edge ☁️⛈️",
            "image_url": "/campus/campus_drone.jpg",
            "likes": ["karthik_r", "meera_k", "aravind_n", "priya_d", "aditya_l"],
            "comments": [
                ("karthik_r", "Better head inside before the downpour starts Rohit!", [
                    ("rohit_v", "Packed all the laptops and dev boards into the lab just in time!")
                ])
            ],
            "time_offset": -3600 * 7
        },
        {
            "author": "meera_k",
            "content": "Late night grind in the Engineering Lab. Oscilloscopes, STM32 dev boards, and endless soldering. When the firmware finally boots without a hard-fault exception, that feeling is pure dopamine 🔌⚡",
            "image_url": "/campus/engineering_lab.jpg",
            "likes": ["kavya_p", "rohit_v", "anjali_v", "siddharth_j", "rahul_g"],
            "comments": [
                ("kavya_p", "The bench looks familiar! Left my logic analyzer probes on table 3.", [
                    ("meera_k", "Kept them safe inside the components drawer!")
                ])
            ],
            "time_offset": -3600 * 9
        },
        {
            "author": "tanvi_b",
            "content": "Study session at the Chanakya University Central Library hall. High ceilings, pin-drop silence, and natural sunlight — best spot on campus to get into deep work flow 📚📖",
            "image_url": "/campus/library_hall.jpg",
            "likes": ["ananya_s", "sneha_t", "maya_j", "ritu_s"],
            "comments": [
                ("ananya_s", "Saved my favorite corner desk near the window!", [])
            ],
            "time_offset": -3600 * 12
        },
        {
            "author": "dev_menon",
            "content": "Evening twilight skies over the amphitheatre! Dark storm clouds drifting past as the campus lights turn on. Love this university atmosphere 🌌✨",
            "image_url": "/campus/amphitheatre.jpg",
            "likes": ["arjun_m", "ananya_s", "aravind_n", "divya_c"],
            "comments": [
                ("arjun_m", "Next weekend let's host the AI hackathon briefing right here.", [])
            ],
            "time_offset": -3600 * 15
        },
        {
            "author": "siddharth_j",
            "content": "Silver clouds and gentle sunshine breaking through the courtyard between lectures. Captured this candid sky moment on the way to DSP lab ⛅📸",
            "image_url": "/campus/courtyard.jpg",
            "likes": ["priya_d", "ishaan_w", "kavya_p", "rahul_g"],
            "comments": [],
            "time_offset": -3600 * 18
        },
        {
            "author": "karthik_r",
            "content": "Overcast skies over the sports grounds! Cool cloud cover makes 5 sets of badminton after hours of algorithm analysis so much more refreshing 🏸🏃☁️",
            "image_url": "/campus/sports_complex.jpg",
            "likes": ["rohit_v", "aditya_l", "harsh_p"],
            "comments": [
                ("rohit_v", "Rematch tomorrow evening!", [])
            ],
            "time_offset": -3600 * 21
        },
        {
            "author": "ritu_s",
            "content": "Watching the rain clouds drift past the lounge windows with a hot cup of chai and a chess board after class ☕🌧️♟️",
            "image_url": "/campus/student_lounge.jpg",
            "likes": ["harsh_p", "aditya_l", "ananya_s"],
            "comments": [
                ("harsh_p", "That knight fork in game 2 was brutal Ritu!", [])
            ],
            "time_offset": -3600 * 24
        },
        {
            "author": "priya_d",
            "content": "Windy skies and heavy cloud blankets over the Academic Block today. Looks like rain is heading straight for Bangalore airport and campus ☁️💨",
            "image_url": "/campus/academic_block.jpg",
            "likes": ["siddharth_j", "anjali_v", "meera_k"],
            "comments": [],
            "time_offset": -3600 * 27
        },
        {
            "author": "nikhil_b",
            "content": "Quick benchmark update: software 3D rasterizer hitting 30 FPS purely on CPU without OpenGL or GPU shaders! Vertex transforms running with SSE4.1 intrinsics 🖥️",
            "image_url": None,
            "likes": ["aravind_n", "dev_menon"],
            "comments": [
                ("aravind_n", "Love bare metal rendering. Bring your laptop to the lounge tomorrow!", [])
            ],
            "time_offset": -3600 * 30
        },
        {
            "author": "sneha_t",
            "content": "Shipped v0.3 of our B+ Tree engine. Write-ahead logging (WAL) passed all crash recovery tests with zero data corruption! Database systems are so satisfying.",
            "image_url": None,
            "likes": ["tanvi_b", "aravind_n", "maya_j"],
            "comments": [],
            "time_offset": -3600 * 33
        },
        {
            "author": "harsh_p",
            "content": "Just solved 4 problems in the campus algorithmic contest! First year and already hooked on competitive programming. Big thanks to the seniors for mentoring us 🙌",
            "image_url": None,
            "likes": ["nikhil_b", "ritu_s", "aravind_n"],
            "comments": [],
            "time_offset": -3600 * 36
        }
    ]

    print(f"📝 Publishing {len(posts_data)} authentic university social posts...")
    for p_info in posts_data:
        ok, post, _ = service.create_post(
            author=p_info["author"],
            content=p_info["content"],
            image_url=p_info.get("image_url")
        )
        if not ok or not post:
            continue

        offset = p_info.get("time_offset", 0)
        post.created_at = now + offset
        post.timestamp = post.created_at
        with db._connection() as conn:
            conn.execute("UPDATE posts SET created_at = ? WHERE post_id = ?", (post.created_at, post.post_id))
            conn.commit()

        for liker in p_info.get("likes", []):
            service.toggle_like(post.post_id, liker)

        for author, text, *replies in p_info.get("comments", []):
            ok, root_comment, _ = service.add_comment(post.post_id, author, text)
            if ok and root_comment and replies:
                for reply_list in replies:
                    for rep_author, rep_text in reply_list:
                        service.add_comment(post.post_id, rep_author, rep_text, parent_id=root_comment.comment_id)

    for u in service.user_posts:
        service.user_posts[u].sort(key=lambda p: p.created_at, reverse=True)

    print("✅ Seed Data successfully reverted to 100% fictional student personas and campus posts!")


if __name__ == "__main__":
    seed_database()
