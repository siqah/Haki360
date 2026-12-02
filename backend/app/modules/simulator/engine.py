from app.modules.simulator.schemas import OfficerLoad, ScenarioInput, SimulationResult


def simulate(officers: list[OfficerLoad], scenario: ScenarioInput) -> SimulationResult:
    """Copy the load in memory. This function has no database session and cannot assign cases."""
    baseline = [officer.model_copy() for officer in officers]
    scenario_loads = {officer.officer_id: officer.model_copy() for officer in officers}
    if scenario.reassign_from_id in scenario_loads and scenario.reassign_to_id in scenario_loads:
        source = scenario_loads[scenario.reassign_from_id]
        target = scenario_loads[scenario.reassign_to_id]
        moved = min(scenario.reassign_count, source.open_cases)
        source.open_cases -= moved
        target.open_cases += moved
    if scenario.extra_cases and scenario_loads:
        target_id = scenario.reassign_to_id or next(iter(scenario_loads))
        if target_id in scenario_loads:
            scenario_loads[target_id].open_cases += scenario.extra_cases
    return SimulationResult(
        baseline=baseline,
        scenario=list(scenario_loads.values()),
    )
