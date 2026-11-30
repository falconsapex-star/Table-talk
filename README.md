# Table-talk
## Running with Docker

1. Build the Docker image:
   ```bash
   docker build -t table-talk .
   ```

2. Run the container:
   ```bash
   docker run -p 3000:3000 table-talk
   ```

3. Open your browser and go to: `http://localhost:3000`



   ## Running with Docker Compose (Recommended)

1. Start the application:
   ```bash
   docker compose up --build
   ```

2. Open your browser and go to: `http://localhost:3000`
