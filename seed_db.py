import os
import re
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

def run_seed():
    env_path = Path(__file__).resolve().parent / ".env"
    load_dotenv(dotenv_path=env_path)
    
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        print("[Error] DATABASE_URL not found in .env")
        return
        
    print(f"Connecting to database: {db_url.split('@')[-1]}")
    
    # Enable multi-statement handling if needed or execute statement by statement
    engine = create_engine(db_url)
    
    sql_file = Path(__file__).resolve().parent / "seed_vehicles.sql"
    if not sql_file.exists():
        print(f"[Error] SQL file not found at: {sql_file}")
        return
        
    with open(sql_file, "r", encoding="utf-8") as f:
        sql_content = f.read()
        
    # Split queries by semicolon, filtering out empty ones
    # A simple split might break if semicolons are inside quotes, but our seed file doesn't have semicolons inside text values.
    # To be safe, we can parse statements.
    raw_statements = sql_content.split(";")
    statements = []
    for stmt in raw_statements:
        clean = stmt.strip()
        if clean and not clean.startswith("--"):
            statements.append(clean)
            
    print(f"Parsed {len(statements)} statements from SQL file.")
    
    with engine.begin() as conn:
        conn.execute(text("SET FOREIGN_KEY_CHECKS = 0;"))
        for i, stmt in enumerate(statements, 1):
            if stmt.upper().startswith("USE "):
                continue # SQLAlchemy handles database selection via the connection URL
            try:
                conn.execute(text(stmt))
                print(f"Executed statement {i}/{len(statements)}")
            except Exception as e:
                print(f"[Error] Failed executing statement {i}: {e}")
                print(f"Statement: {stmt[:100]}...")
                conn.execute(text("SET FOREIGN_KEY_CHECKS = 1;"))
                raise e
        conn.execute(text("SET FOREIGN_KEY_CHECKS = 1;"))
                
    print("[Success] Database seeded successfully!")

if __name__ == "__main__":
    run_seed()
