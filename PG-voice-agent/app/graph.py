"""LangGraph StateGraph for the evening frost check."""
from langgraph.graph import END, START, StateGraph

from app.nodes.advisory import make_advisory
from app.nodes.frost_assessment import make_assess
from app.nodes.persistence import make_persist
from app.nodes.validation import validate_input, validate_weather
from app.nodes.weather import make_fetch_weather
from app.schemas import AgentResponse
from app.state import AgentState


def format_response(state):
    return {"response": AgentResponse(**state["response"]).model_dump(mode="json")}


def build_graph(weather, store, advisor, margin: float):
    graph = StateGraph(AgentState)
    graph.add_node("validate_input", validate_input)
    graph.add_node("fetch_weather", make_fetch_weather(weather))
    graph.add_node("validate_weather", validate_weather)
    graph.add_node("assess_frost", make_assess(margin))
    graph.add_node("generate_advisory", make_advisory(advisor))
    graph.add_node("persist", make_persist(store))
    graph.add_node("format_response", format_response)
    graph.add_edge(START, "validate_input")
    graph.add_edge("validate_input", "fetch_weather")
    graph.add_conditional_edges("fetch_weather", lambda s: "assess_frost" if s.get("weather_error") else "validate_weather",
                                ["assess_frost", "validate_weather"])
    graph.add_edge("validate_weather", "assess_frost")
    graph.add_edge("assess_frost", "generate_advisory")
    graph.add_edge("generate_advisory", "persist")
    graph.add_edge("persist", "format_response")
    graph.add_edge("format_response", END)
    return graph.compile()
