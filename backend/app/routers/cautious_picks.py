import logging
from fastapi import APIRouter
from app.models import CautiousPicksRequest, CautiousPicksResponse
from app import solver

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/cautious-picks", tags=["cautious-picks"])


@router.post("/", response_model=CautiousPicksResponse)
async def get_cautious_picks(request: CautiousPicksRequest) -> CautiousPicksResponse:
    """Get mandatory curso1 subjects and dependencies given fixed curso2 subjects."""
    logger.debug("cautious picks request: %s", request.model_dump())
    return solver.solve_cautious_picks(request)
