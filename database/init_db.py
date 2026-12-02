"""CLI script to initialize MakeMyThali SQLite database and optionally sync assets to S3."""

import argparse
import os
import sys

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


def main():
    parser = argparse.ArgumentParser(description="Initialize MakeMyThali DB & S3 assets.")
    parser.add_argument("--sync-s3", action="store_true", help="Upload local menu & poster images to S3.")
    args = parser.parse_args()

    import app as backend_app  # noqa: E402
    from database import get_db_path, save_all_data, sync_project_assets_to_s3  # noqa: E402

    db_path = get_db_path(ROOT_DIR)
    print(f"Database ready at: {db_path}")

    if args.sync_s3:
        res = sync_project_assets_to_s3(
            project_root=ROOT_DIR,
            frontend_dir=os.path.join(ROOT_DIR, "frontend"),
            food_items=backend_app.food_items_data,
            thali_components=backend_app.thali_components_data,
            home_config=backend_app.home_screen_config,
        )
        print(res["message"])
        if res.get("success"):
            save_all_data(
                db_path,
                {
                    "food_items": backend_app.food_items_data,
                    "thali_components": backend_app.thali_components_data,
                    "home_screen_config": backend_app.home_screen_config,
                },
            )
            print("Updated S3 URLs saved to database.")


if __name__ == "__main__":
    main()
