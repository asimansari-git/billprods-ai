from dataclasses import dataclass
from typing import Any, Callable
from sqlalchemy.orm import Session


TOOL_REGISTRY: dict[str, "ToolDefinition"] = {}

MAX_LIMIT = 50


@dataclass
class ToolDefinition:
    name: str
    description: str
    parameters: dict
    handler: Callable


def register_tool(name: str, description: str, parameters: dict):
    def decorator(func: Callable):
        TOOL_REGISTRY[name] = ToolDefinition(
            name=name,
            description=description,
            parameters=parameters,
            handler=func,
        )
        return func

    return decorator


def get_tool_schemas() -> list[dict]:
    return [
        {
            "name": tool.name,
            "description": tool.description,
            "parameters": tool.parameters,
        }
        for tool in TOOL_REGISTRY.values()
    ]


def _coerce_args(tool: ToolDefinition, args: dict) -> dict:
    properties = tool.parameters.get("properties", {})
    coerced: dict[str, Any] = {}
    for key, value in (args or {}).items():
        if key not in properties or value is None:
            continue
        declared = str(properties[key].get("type", "STRING")).upper()
        try:
            if declared == "INTEGER":
                coerced[key] = int(value)
            elif declared == "NUMBER":
                coerced[key] = float(value)
            else:
                coerced[key] = str(value).strip()
        except (TypeError, ValueError):
            continue
    if "limit" in coerced:
        coerced["limit"] = max(1, min(int(coerced["limit"]), MAX_LIMIT))
    return coerced


def execute_tool(name: str, args: dict, db: Session, user_id: int) -> dict:
    tool = TOOL_REGISTRY.get(name)
    if not tool:
        return {"error": f"Unknown tool '{name}'."}
    try:
        coerced_args = _coerce_args(tool, args)
        result = tool.handler(db=db, user_id=user_id, **coerced_args)
        return result if isinstance(result, dict) else {"result": result}
    except Exception as e:
        return {"error": f"Tool '{name}' failed: {str(e)}"}


def clean_dict(data: dict) -> dict:
    return {key: value for key, value in data.items() if value not in (None, "", [], {})}
